import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const { rows } = await query(
      `SELECT id, full_name, email, role, bio, avatar_color, theme,
              notify_email, notify_deadlines, notify_project_updates, notify_weekly_digest,
              created_at, updated_at
       FROM users WHERE id = $1`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Session expired or user no longer exists.' });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
