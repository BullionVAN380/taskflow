import express from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json({
    settings: {
      theme: req.user.theme,
      notify_email: req.user.notify_email,
      notify_deadlines: req.user.notify_deadlines,
      notify_project_updates: req.user.notify_project_updates,
      notify_weekly_digest: req.user.notify_weekly_digest,
    },
  });
});

router.put('/', async (req, res, next) => {
  try {
    const theme = ['light', 'dark'].includes(req.body.theme) ? req.body.theme : req.user.theme;
    const notifyEmail =
      typeof req.body.notify_email === 'boolean' ? req.body.notify_email : req.user.notify_email;
    const notifyDeadlines =
      typeof req.body.notify_deadlines === 'boolean'
        ? req.body.notify_deadlines
        : req.user.notify_deadlines;
    const notifyProjectUpdates =
      typeof req.body.notify_project_updates === 'boolean'
        ? req.body.notify_project_updates
        : req.user.notify_project_updates;
    const notifyWeeklyDigest =
      typeof req.body.notify_weekly_digest === 'boolean'
        ? req.body.notify_weekly_digest
        : req.user.notify_weekly_digest;

    const { rows } = await query(
      `UPDATE users
       SET theme = $1,
           notify_email = $2,
           notify_deadlines = $3,
           notify_project_updates = $4,
           notify_weekly_digest = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING id, full_name, email, role, bio, avatar_color, theme,
                 notify_email, notify_deadlines, notify_project_updates, notify_weekly_digest,
                 created_at, updated_at`,
      [
        theme,
        notifyEmail,
        notifyDeadlines,
        notifyProjectUpdates,
        notifyWeeklyDigest,
        req.user.id,
      ]
    );

    await logActivity({
      userId: req.user.id,
      action: 'settings_updated',
      entityType: 'settings',
      entityId: req.user.id,
      description: 'Updated workspace preferences and notification settings',
    });

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
