import { query } from '../config/db.js';

export async function logActivity({ userId, action, entityType, entityId = null, description }) {
  try {
    await query(
      `INSERT INTO activities (user_id, action, entity_type, entity_id, description)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, entityType, entityId, description]
    );
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}

export async function createNotification({ userId, title, message, type = 'info', link = '/tasks' }) {
  try {
    const { rows } = await query(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, title, message, type, link]
    );
    return rows[0];
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
}
