import express from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { createNotification, logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(requireAuth);

const VALID_STATUSES = ['todo', 'in_progress', 'under_review', 'completed'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

router.get('/', async (req, res, next) => {
  try {
    const { search, status, priority, category, project_id } = req.query;
    const conditions = ['t.user_id = $1'];
    const params = [req.user.id];

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
    }
    if (status && VALID_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`t.status = $${params.length}`);
    }
    if (priority && VALID_PRIORITIES.includes(priority)) {
      params.push(priority);
      conditions.push(`t.priority = $${params.length}`);
    }
    if (category && String(category).trim() && category !== 'all') {
      params.push(String(category).trim());
      conditions.push(`t.category = $${params.length}`);
    }
    if (project_id && project_id !== 'all') {
      if (project_id === 'unassigned') {
        conditions.push('t.project_id IS NULL');
      } else {
        params.push(project_id);
        conditions.push(`t.project_id = $${params.length}`);
      }
    }

    const { rows } = await query(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.position ASC, t.due_date ASC NULLS LAST, t.created_at DESC`,
      params
    );

    res.json({ tasks: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : 'todo';
    const priority = VALID_PRIORITIES.includes(req.body.priority) ? req.body.priority : 'medium';
    const category = String(req.body.category || 'General').trim().slice(0, 64) || 'General';
    const dueDate = req.body.due_date || null;
    const projectId = req.body.project_id || null;

    if (title.length < 2) {
      throw new AppError('Task title must be at least 2 characters.', 400);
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
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM tasks WHERE user_id = $1 AND status = $2',
      [req.user.id, status]
    );
    const position = posRes.rows[0].next_pos;
    const completedAt = status === 'completed' ? new Date().toISOString() : null;

    const { rows } = await query(
      `INSERT INTO tasks (user_id, project_id, title, description, status, priority, category, due_date, position, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        req.user.id,
        projectId,
        title.slice(0, 200),
        description,
        status,
        priority,
        category,
        dueDate,
        position,
        completedAt,
      ]
    );

    const joined = await query(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1`,
      [rows[0].id]
    );
    const task = joined.rows[0];

    await logActivity({
      userId: req.user.id,
      action: 'task_created',
      entityType: 'task',
      entityId: task.id,
      description: `Created task "${task.title}"`,
    });

    if (priority === 'high' && req.user.notify_deadlines) {
      await createNotification({
        userId: req.user.id,
        title: 'High Priority Task Added',
        message: `"${task.title}" was created with High priority.`,
        type: 'warning',
        link: '/tasks',
      });
    }

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await query('SELECT * FROM tasks WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (existing.rows.length === 0) {
      throw new AppError('Task not found.', 404);
    }

    const prev = existing.rows[0];
    const title = String(req.body.title ?? prev.title).trim();
    const description = String(req.body.description ?? prev.description).trim();
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : prev.status;
    const priority = VALID_PRIORITIES.includes(req.body.priority) ? req.body.priority : prev.priority;
    const category = String(req.body.category ?? prev.category).trim().slice(0, 64) || 'General';
    const dueDate = req.body.due_date === undefined ? prev.due_date : req.body.due_date || null;
    const projectId =
      req.body.project_id === undefined ? prev.project_id : req.body.project_id || null;
    const position =
      req.body.position !== undefined && Number.isInteger(Number(req.body.position))
        ? Number(req.body.position)
        : prev.position;

    if (title.length < 2) {
      throw new AppError('Task title must be at least 2 characters.', 400);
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

    let completedAt = prev.completed_at;
    if (status === 'completed' && prev.status !== 'completed') {
      completedAt = new Date().toISOString();
    } else if (status !== 'completed' && prev.status === 'completed') {
      completedAt = null;
    }

    await query(
      `UPDATE tasks
       SET project_id = $1, title = $2, description = $3, status = $4, priority = $5,
           category = $6, due_date = $7, position = $8, completed_at = $9, updated_at = NOW()
       WHERE id = $10 AND user_id = $11`,
      [
        projectId,
        title.slice(0, 200),
        description,
        status,
        priority,
        category,
        dueDate,
        position,
        completedAt,
        req.params.id,
        req.user.id,
      ]
    );

    const joined = await query(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1`,
      [req.params.id]
    );
    const task = joined.rows[0];

    const actionDesc =
      prev.status !== status
        ? `Moved "${task.title}" to ${status.replace('_', ' ')}`
        : `Updated task "${task.title}"`;

    await logActivity({
      userId: req.user.id,
      action: prev.status !== status ? 'task_status_changed' : 'task_updated',
      entityType: 'task',
      entityId: task.id,
      description: actionDesc,
    });

    if (status === 'completed' && prev.status !== 'completed') {
      await createNotification({
        userId: req.user.id,
        title: 'Task Completed',
        message: `You completed "${task.title}".`,
        type: 'success',
        link: '/tasks',
      });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!VALID_STATUSES.includes(status)) {
      throw new AppError('Invalid task status.', 400);
    }

    const existing = await query('SELECT * FROM tasks WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (existing.rows.length === 0) {
      throw new AppError('Task not found.', 404);
    }

    const prev = existing.rows[0];
    const position =
      req.body.position !== undefined && Number.isInteger(Number(req.body.position))
        ? Number(req.body.position)
        : prev.position;

    let completedAt = prev.completed_at;
    if (status === 'completed' && prev.status !== 'completed') {
      completedAt = new Date().toISOString();
    } else if (status !== 'completed' && prev.status === 'completed') {
      completedAt = null;
    }

    await query(
      `UPDATE tasks
       SET status = $1, position = $2, completed_at = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5`,
      [status, position, completedAt, req.params.id, req.user.id]
    );

    const joined = await query(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1`,
      [req.params.id]
    );

    if (prev.status !== status) {
      await logActivity({
        userId: req.user.id,
        action: 'task_status_changed',
        entityType: 'task',
        entityId: req.params.id,
        description: `Moved "${joined.rows[0].title}" to ${status.replace('_', ' ')}`,
      });
    }

    res.json({ task: joined.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id, title',
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      throw new AppError('Task not found.', 404);
    }

    await logActivity({
      userId: req.user.id,
      action: 'task_deleted',
      entityType: 'task',
      entityId: rows[0].id,
      description: `Deleted task "${rows[0].title}"`,
    });

    res.json({ message: 'Task deleted successfully.', id: rows[0].id });
  } catch (err) {
    next(err);
  }
});

export default router;
