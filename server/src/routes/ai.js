import express from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateTaskPlan, isGeminiConfigured } from '../services/geminiPlanner.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/status', (req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: 'gemini-4-hydrogen',
  });
});

router.post('/plan', async (req, res, next) => {
  try {
    const goal = String(req.body.goal || '').trim();
    const projectId = req.body.project_id || null;

    if (goal.length < 5) {
      throw new AppError('Please describe your goal in at least 5 characters.', 400);
    }

    let projectContext = '';
    let existingTasks = [];

    if (projectId) {
      const projRes = await query(
        'SELECT name, description FROM projects WHERE id = $1 AND user_id = $2',
        [projectId, req.user.id]
      );
      if (projRes.rows.length > 0) {
        const p = projRes.rows[0];
        projectContext = `${p.name}${p.description ? ` — ${p.description}` : ''}`;
      }
      const taskRes = await query(
        'SELECT title, status, priority FROM tasks WHERE project_id = $1 AND user_id = $2',
        [projectId, req.user.id]
      );
      existingTasks = taskRes.rows;
    }

    const plan = await generateTaskPlan({ goal, projectContext, existingTasks });

    await logActivity({
      userId: req.user.id,
      action: 'ai_plan_generated',
      entityType: 'ai',
      entityId: projectId,
      description: `Generated AI Smart Plan for "${goal.slice(0, 60)}"`,
    });

    res.json(plan);
  } catch (err) {
    next(err);
  }
});

router.post('/apply-plan', async (req, res, next) => {
  try {
    const tasks = Array.isArray(req.body.tasks) ? req.body.tasks : [];
    const projectId = req.body.project_id || null;

    if (tasks.length === 0) {
      throw new AppError('No tasks provided to import.', 400);
    }

    if (projectId) {
      const proj = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [
        projectId,
        req.user.id,
      ]);
      if (proj.rows.length === 0) {
        throw new AppError('Selected project does not exist.', 400);
      }
    }

    const posRes = await query(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM tasks WHERE user_id = $1 AND status = 'todo'",
      [req.user.id]
    );
    let nextPos = posRes.rows[0].next_pos;

    const created = [];
    for (const item of tasks.slice(0, 10)) {
      const title = String(item.title || '').trim().slice(0, 200);
      if (title.length < 2) continue;

      const priority = ['low', 'medium', 'high'].includes(item.priority) ? item.priority : 'medium';
      const category = String(item.category || 'AI Plan').trim().slice(0, 64) || 'AI Plan';
      const dueDate = item.due_date || null;

      const { rows } = await query(
        `INSERT INTO tasks (user_id, project_id, title, description, status, priority, category, due_date, position)
         VALUES ($1, $2, $3, $4, 'todo', $5, $6, $7, $8)
         RETURNING id`,
        [
          req.user.id,
          projectId,
          title,
          String(item.description || ''),
          priority,
          category,
          dueDate,
          nextPos++,
        ]
      );

      const joined = await query(
        `SELECT t.*, p.name AS project_name, p.color AS project_color
         FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
         WHERE t.id = $1`,
        [rows[0].id]
      );
      created.push(joined.rows[0]);
    }

    await logActivity({
      userId: req.user.id,
      action: 'ai_tasks_imported',
      entityType: 'task',
      entityId: projectId,
      description: `Added ${created.length} AI-planned tasks to workspace`,
    });

    res.status(201).json({ tasks: created });
  } catch (err) {
    next(err);
  }
});

export default router;
