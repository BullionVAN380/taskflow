import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function timestampOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export async function seedDatabase() {
  const demoEmail = 'alex@taskflow.io';
  const existing = await query('SELECT id FROM users WHERE email = $1', [demoEmail]);
  if (existing.rows.length > 0) {
    console.log('Seed data already exists for alex@taskflow.io. Skipping.');
    return;
  }

  const passwordHash = await bcrypt.hash('TaskFlow123!', 10);
  const userRes = await query(
    `INSERT INTO users (full_name, email, password_hash, role, bio, avatar_color, theme)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      'Alex Rivera',
      demoEmail,
      passwordHash,
      'Senior Product Lead',
      'Leading product design, sprint delivery, and platform architecture at TaskFlow.',
      '#6D28D9',
      'light',
    ]
  );
  const userId = userRes.rows[0].id;

  const projectDefinitions = [
    {
      name: 'Nexora SaaS Redesign',
      description: 'Modernize the core web application UI, design tokens, and onboarding flow.',
      color: '#6D28D9',
      status: 'active',
      due_date: dateOffset(14),
    },
    {
      name: 'Q4 API & Security Hardening',
      description: 'Audit authentication endpoints, rate limiting, and PostgreSQL query performance.',
      color: '#1E3A8A',
      status: 'active',
      due_date: dateOffset(9),
    },
    {
      name: 'Mobile Companion Beta',
      description: 'Prepare responsive views, push notifications, and offline task sync.',
      color: '#0F766E',
      status: 'active',
      due_date: dateOffset(25),
    },
    {
      name: 'Customer Analytics Launch',
      description: 'Ship interactive Recharts productivity dashboards and exportable weekly digests.',
      color: '#4338CA',
      status: 'completed',
      due_date: dateOffset(-2),
    },
  ];

  const projects = {};
  for (const p of projectDefinitions) {
    const res = await query(
      `INSERT INTO projects (user_id, name, description, color, status, due_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, p.name, p.description, p.color, p.status, p.due_date]
    );
    projects[p.name] = res.rows[0].id;
  }

  const taskDefinitions = [
    {
      project: 'Nexora SaaS Redesign',
      title: 'Finalize navy & purple design token palette',
      description: 'Ensure WCAG AA contrast across both light and dark themes.',
      status: 'completed',
      priority: 'high',
      category: 'Design',
      due_date: dateOffset(-4),
      completed_at: timestampOffset(-4),
      created_at: timestampOffset(-6),
    },
    {
      project: 'Nexora SaaS Redesign',
      title: 'Build collapsible sidebar navigation shell',
      description: 'Support desktop collapse toggle and mobile slide-over drawer.',
      status: 'completed',
      priority: 'medium',
      category: 'Frontend',
      due_date: dateOffset(-2),
      completed_at: timestampOffset(-2),
      created_at: timestampOffset(-5),
    },
    {
      project: 'Nexora SaaS Redesign',
      title: 'Implement Kanban drag-and-drop column transitions',
      description: 'Persist column status and ordering directly to PostgreSQL.',
      status: 'in_progress',
      priority: 'high',
      category: 'Frontend',
      due_date: dateOffset(2),
      completed_at: null,
      created_at: timestampOffset(-3),
    },
    {
      project: 'Nexora SaaS Redesign',
      title: 'Design empty states for projects and notifications',
      description: 'Create calm, actionable empty-state cards with primary CTAs.',
      status: 'under_review',
      priority: 'low',
      category: 'Design',
      due_date: dateOffset(4),
      completed_at: null,
      created_at: timestampOffset(-2),
    },
    {
      project: 'Q4 API & Security Hardening',
      title: 'Add JWT middleware and route protection',
      description: 'Verify Bearer tokens and enforce strict per-user resource ownership.',
      status: 'completed',
      priority: 'high',
      category: 'Backend',
      due_date: dateOffset(-1),
      completed_at: timestampOffset(-1),
      created_at: timestampOffset(-4),
    },
    {
      project: 'Q4 API & Security Hardening',
      title: 'Run PostgreSQL index review for task filters',
      description: 'Check query plans on user_id, status, and due_date composite filters.',
      status: 'todo',
      priority: 'high',
      category: 'Database',
      due_date: dateOffset(-1), // Intentionally overdue so dashboard shows overdue metric
      completed_at: null,
      created_at: timestampOffset(-5),
    },
    {
      project: 'Q4 API & Security Hardening',
      title: 'Configure Helmet security headers and CORS policy',
      description: 'Lock down origins to configured CLIENT_URL and sanitize error payloads.',
      status: 'in_progress',
      priority: 'medium',
      category: 'Security',
      due_date: dateOffset(1),
      completed_at: null,
      created_at: timestampOffset(-1),
    },
    {
      project: 'Mobile Companion Beta',
      title: 'Optimize calendar grid for tablet and mobile viewports',
      description: 'Ensure daily task pills remain readable on narrow screens.',
      status: 'todo',
      priority: 'medium',
      category: 'Frontend',
      due_date: dateOffset(6),
      completed_at: null,
      created_at: timestampOffset(-1),
    },
    {
      project: 'Mobile Companion Beta',
      title: 'Prepare beta tester onboarding guide',
      description: 'Document key workflows and feedback channels for early users.',
      status: 'todo',
      priority: 'low',
      category: 'Documentation',
      due_date: dateOffset(10),
      completed_at: null,
      created_at: timestampOffset(0),
    },
    {
      project: 'Customer Analytics Launch',
      title: 'Integrate Recharts weekly velocity bar chart',
      description: 'Display created vs completed task trends over the last 7 days.',
      status: 'completed',
      priority: 'high',
      category: 'Analytics',
      due_date: dateOffset(-3),
      completed_at: timestampOffset(0),
      created_at: timestampOffset(-3),
    },
    {
      project: 'Customer Analytics Launch',
      title: 'Verify dashboard KPI aggregation queries',
      description: 'Cross-check total, completed, pending, and overdue counts.',
      status: 'completed',
      priority: 'medium',
      category: 'QA',
      due_date: dateOffset(-2),
      completed_at: timestampOffset(-3),
      created_at: timestampOffset(-5),
    },
    {
      project: null,
      title: 'Prepare Friday stakeholder sprint demo',
      description: 'Walk through dashboard metrics, Kanban board, and AI Smart Planner.',
      status: 'under_review',
      priority: 'high',
      category: 'Operations',
      due_date: dateOffset(3),
      completed_at: null,
      created_at: timestampOffset(0),
    },
  ];

  for (let i = 0; i < taskDefinitions.length; i++) {
    const t = taskDefinitions[i];
    await query(
      `INSERT INTO tasks (user_id, project_id, title, description, status, priority, category, due_date, position, completed_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        userId,
        t.project ? projects[t.project] : null,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.category,
        t.due_date,
        i,
        t.completed_at,
        t.created_at,
      ]
    );
  }

  const notifications = [
    {
      title: 'Overdue Task Reminder',
      message: '"Run PostgreSQL index review for task filters" passed its target deadline.',
      type: 'deadline',
      is_read: false,
      link: '/tasks',
    },
    {
      title: 'Project Milestone Reached',
      message: '"Customer Analytics Launch" reached 100% task completion.',
      type: 'success',
      is_read: false,
      link: '/projects',
    },
    {
      title: 'Upcoming Sprint Demo',
      message: '"Prepare Friday stakeholder sprint demo" is currently Under Review.',
      type: 'info',
      is_read: true,
      link: '/kanban',
    },
  ];

  for (const n of notifications) {
    await query(
      `INSERT INTO notifications (user_id, title, message, type, is_read, link)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, n.title, n.message, n.type, n.is_read, n.link]
    );
  }

  const activities = [
    {
      action: 'task_completed',
      entity_type: 'task',
      description: 'Completed "Integrate Recharts weekly velocity bar chart"',
      created_at: timestampOffset(0),
    },
    {
      action: 'task_status_changed',
      entity_type: 'task',
      description: 'Moved "Prepare Friday stakeholder sprint demo" to under review',
      created_at: timestampOffset(-1),
    },
    {
      action: 'task_completed',
      entity_type: 'task',
      description: 'Completed "Add JWT middleware and route protection"',
      created_at: timestampOffset(-1),
    },
    {
      action: 'project_created',
      entity_type: 'project',
      description: 'Created project "Mobile Companion Beta"',
      created_at: timestampOffset(-2),
    },
  ];

  for (const a of activities) {
    await query(
      `INSERT INTO activities (user_id, action, entity_type, description, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, a.action, a.entity_type, a.description, a.created_at]
    );
  }

  console.log('Seeded TaskFlow demo workspace (alex@taskflow.io / TaskFlow123!).');
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await pool.end();
      process.exit(1);
    });
}
