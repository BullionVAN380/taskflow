import express from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { createNotification, logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(requireAuth);

const VALID_STATUSES = ['active', 'on_hold', 'completed', 'archived'];

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*,
              COUNT(t.id)::int AS total_tasks,
              COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS completed_tasks,
              CASE
                WHEN COUNT(t.id) = 0 THEN 0
                ELSE ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)) * 100)::int
              END AS completion_percentage
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.user_id = $1
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ projects: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*,
              COUNT(t.id)::int AS total_tasks,
              COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS completed_tasks,
              CASE
                WHEN COUNT(t.id) = 0 THEN 0
                ELSE ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)) * 100)::int
              END AS completion_percentage
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.id = $1 AND p.user_id = $2
       GROUP BY p.id`,
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      throw new AppError('Project not found.', 404);
    }

    const tasksRes = await query(
      `SELECT * FROM tasks WHERE project_id = $1 AND user_id = $2 ORDER BY position ASC, created_at DESC`,
      [req.params.id, req.user.id]
    );

    res.json({ project: rows[0], tasks: tasksRes.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const color = String(req.body.color || '#6D28D9').trim().slice(0, 32);
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : 'active';
    const dueDate = req.body.due_date || null;

    if (name.length < 2) {
      throw new AppError('Project name must be at least 2 characters.', 400);
    }

    const { rows } = await query(
      `INSERT INTO projects (user_id, name, description, color, status, due_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, name.slice(0, 140), description, color, status, dueDate]
    );

    const project = {
      ...rows[0],
      total_tasks: 0,
      completed_tasks: 0,
      completion_percentage: 0,
    };

    await logActivity({
      userId: req.user.id,
      action: 'project_created',
      entityType: 'project',
      entityId: project.id,
      description: `Created project "${project.name}"`,
    });

    if (req.user.notify_project_updates) {
      await createNotification({
        userId: req.user.id,
        title: 'New Project Created',
        message: `Project "${project.name}" has been added to your workspace.`,
        type: 'info',
        link: '/projects',
      });
    }

    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await query('SELECT * FROM projects WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (existing.rows.length === 0) {
      throw new AppError('Project not found.', 404);
    }

    const prev = existing.rows[0];
    const name = String(req.body.name ?? prev.name).trim();
    const description = String(req.body.description ?? prev.description).trim();
    const color = String(req.body.color ?? prev.color).trim().slice(0, 32);
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : prev.status;
    const dueDate = req.body.due_date === undefined ? prev.due_date : req.body.due_date || null;

    if (name.length < 2) {
      throw new AppError('Project name must be at least 2 characters.', 400);
    }

    await query(
      `UPDATE projects
       SET name = $1, description = $2, color = $3, status = $4, due_date = $5, updated_at = NOW()
       WHERE id = $6 AND user_id = $7`,
      [name.slice(0, 140), description, color, status, dueDate, req.params.id, req.user.id]
    );

    const { rows } = await query(
      `SELECT p.*,
              COUNT(t.id)::int AS total_tasks,
              COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS completed_tasks,
              CASE
                WHEN COUNT(t.id) = 0 THEN 0
                ELSE ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)) * 100)::int
              END AS completion_percentage
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.id = $1 AND p.user_id = $2
       GROUP BY p.id`,
      [req.params.id, req.user.id]
    );

    await logActivity({
      userId: req.user.id,
      action: 'project_updated',
      entityType: 'project',
      entityId: req.params.id,
      description: `Updated project "${rows[0].name}"`,
    });

    res.json({ project: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      'DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id, name',
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      throw new AppError('Project not found.', 404);
    }

    await logActivity({
      userId: req.user.id,
      action: 'project_deleted',
      entityType: 'project',
      entityId: rows[0].id,
      description: `Deleted project "${rows[0].name}"`,
    });

    res.json({ message: 'Project deleted successfully.', id: rows[0].id });
  } catch (err) {
    next(err);
  }
});

export default router;
