import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { createNotification, logActivity } from '../utils/activityLogger.js';

const router = express.Router();

const SAFE_USER_COLS = `
  id, full_name, email, role, bio, avatar_color, theme,
  notify_email, notify_deadlines, notify_project_updates, notify_weekly_digest,
  created_at, updated_at
`;

function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = String(req.body.role || 'Product Designer').trim().slice(0, 80);

    if (fullName.length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (password.length < 8) {
      throw new AppError('Password must be at least 8 characters long.', 400);
    }

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const colors = ['#6D28D9', '#1D4ED8', '#0F766E', '#4338CA', '#7C3AED'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const { rows } = await query(
      `INSERT INTO users (full_name, email, password_hash, role, avatar_color)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${SAFE_USER_COLS}`,
      [fullName, email, passwordHash, role || 'Workspace Member', avatarColor]
    );

    const user = rows[0];
    const token = signToken(user.id);

    await createNotification({
      userId: user.id,
      title: 'Welcome to TaskFlow',
      message: 'Your workspace is ready. Create your first project or open the Kanban board to start organizing.',
      type: 'success',
      link: '/projects',
    });

    await logActivity({
      userId: user.id,
      action: 'account_created',
      entityType: 'user',
      entityId: user.id,
      description: 'Joined TaskFlow and initialized workspace',
    });

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      throw new AppError('Invalid email or password.', 401);
    }

    const userRecord = rows[0];
    const match = await bcrypt.compare(password, userRecord.password_hash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(userRecord.id);
    const { password_hash: _removed, ...user } = userRecord;

    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const fullName = String(req.body.full_name ?? req.user.full_name).trim();
    const role = String(req.body.role ?? req.user.role).trim().slice(0, 80);
    const bio = String(req.body.bio ?? req.user.bio).trim().slice(0, 500);
    const avatarColor = String(req.body.avatar_color ?? req.user.avatar_color).trim().slice(0, 32);

    if (fullName.length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }

    const { rows } = await query(
      `UPDATE users
       SET full_name = $1, role = $2, bio = $3, avatar_color = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING ${SAFE_USER_COLS}`,
      [fullName, role || 'Workspace Member', bio, avatarColor || '#6D28D9', req.user.id]
    );

    await logActivity({
      userId: req.user.id,
      action: 'profile_updated',
      entityType: 'user',
      entityId: req.user.id,
      description: 'Updated profile details',
    });

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required.', 400);
    }
    if (newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters long.', 400);
    }

    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 401);
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      nextHash,
      req.user.id,
    ]);

    await logActivity({
      userId: req.user.id,
      action: 'password_changed',
      entityType: 'user',
      entityId: req.user.id,
      description: 'Changed account password',
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
