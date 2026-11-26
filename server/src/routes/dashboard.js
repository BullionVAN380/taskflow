import express from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const statsRes = await query(
      `SELECT
         COUNT(*)::int AS total_tasks,
         COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_tasks,
         COUNT(*) FILTER (WHERE status <> 'completed')::int AS pending_tasks,
         COUNT(*) FILTER (WHERE status <> 'completed' AND due_date < CURRENT_DATE)::int AS overdue_tasks,
         COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress_tasks,
         COUNT(*) FILTER (WHERE status = 'under_review')::int AS under_review_tasks
       FROM tasks
       WHERE user_id = $1`,
      [userId]
    );

    const statusBreakdownRes = await query(
      `SELECT status, COUNT(*)::int AS count
       FROM tasks WHERE user_id = $1 GROUP BY status`,
      [userId]
    );

    const priorityBreakdownRes = await query(
      `SELECT priority, COUNT(*)::int AS count
       FROM tasks WHERE user_id = $1 GROUP BY priority`,
      [userId]
    );

    // 7-day productivity series (completed vs created per day)
    const weeklySeriesRes = await query(
      `WITH days AS (
         SELECT generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day')::date AS day
       )
       SELECT
         TO_CHAR(d.day, 'Dy') AS label,
         d.day::text AS date,
         COUNT(t_created.id)::int AS created,
         COUNT(t_done.id)::int AS completed
       FROM days d
       LEFT JOIN tasks t_created
         ON t_created.user_id = $1 AND t_created.created_at::date = d.day
       LEFT JOIN tasks t_done
         ON t_done.user_id = $1 AND t_done.completed_at IS NOT NULL AND t_done.completed_at::date = d.day
       GROUP BY d.day
       ORDER BY d.day ASC`,
      [userId]
    );

    const upcomingDeadlinesRes = await query(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       WHERE t.user_id = $1
         AND t.status <> 'completed'
         AND t.due_date IS NOT NULL
       ORDER BY t.due_date ASC, CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END
       LIMIT 6`,
      [userId]
    );

    const activitiesRes = await query(
      `SELECT * FROM activities
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 8`,
      [userId]
    );

    const projectsSummaryRes = await query(
      `SELECT p.id, p.name, p.color, p.status,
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
       ORDER BY p.created_at DESC
       LIMIT 4`,
      [userId]
    );

    res.json({
      stats: statsRes.rows[0],
      statusBreakdown: statusBreakdownRes.rows,
      priorityBreakdown: priorityBreakdownRes.rows,
      weeklyProductivity: weeklySeriesRes.rows,
      upcomingDeadlines: upcomingDeadlinesRes.rows,
      recentActivities: activitiesRes.rows,
      projectsSummary: projectsSummaryRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
