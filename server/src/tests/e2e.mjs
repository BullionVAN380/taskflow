import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://localhost:5000/api';

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  console.log('1. Checking health endpoint...');
  const health = await api('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.database, 'connected');

  console.log('2. Checking unauthenticated route protection...');
  const unauth = await api('/tasks');
  assert.equal(unauth.status, 401);

  console.log('3. Logging in with seeded demo user...');
  const badLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'alex@taskflow.io', password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);

  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'alex@taskflow.io', password: 'TaskFlow123!' },
  });
  assert.equal(login.status, 200);
  assert.ok(login.data.token);
  const demoToken = login.data.token;

  console.log('4. Testing registration & isolated user CRUD...');
  const uniqueEmail = `e2e_${Date.now()}@taskflow.io`;
  const reg = await api('/auth/register', {
    method: 'POST',
    body: {
      full_name: 'E2E Verifier',
      email: uniqueEmail,
      password: 'VerifyPass123!',
      role: 'QA Engineer',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  const token = reg.data.token;

  console.log('5. Testing duplicate registration rejection...');
  const dup = await api('/auth/register', {
    method: 'POST',
    body: {
      full_name: 'Duplicate',
      email: uniqueEmail,
      password: 'VerifyPass123!',
    },
  });
  assert.equal(dup.status, 409);

  console.log('6. Creating & updating project...');
  const projCreate = await api('/projects', {
    method: 'POST',
    token,
    body: { name: 'QA Verification Project', description: 'Testing CRUD', color: '#6D28D9' },
  });
  assert.equal(projCreate.status, 201);
  const projectId = projCreate.data.project.id;

  const projUpdate = await api(`/projects/${projectId}`, {
    method: 'PUT',
    token,
    body: { name: 'QA Verification Project v2' },
  });
  assert.equal(projUpdate.status, 200);
  assert.equal(projUpdate.data.project.name, 'QA Verification Project v2');

  console.log('7. Creating, filtering, updating & Kanban-moving tasks...');
  const task1 = await api('/tasks', {
    method: 'POST',
    token,
    body: {
      title: 'Write integration test',
      description: 'Verify CRUD and auth',
      priority: 'high',
      category: 'QA',
      project_id: projectId,
      due_date: new Date().toISOString().slice(0, 10),
    },
  });
  assert.equal(task1.status, 201);
  const taskId = task1.data.task.id;

  const taskMove = await api(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    token,
    body: { status: 'completed' },
  });
  assert.equal(taskMove.status, 200);
  assert.equal(taskMove.data.task.status, 'completed');

  const projCheck = await api(`/projects/${projectId}`, { token });
  assert.equal(projCheck.status, 200);
  assert.equal(projCheck.data.project.completion_percentage, 100);

  const taskSearch = await api('/tasks?search=integration&priority=high', { token });
  assert.equal(taskSearch.status, 200);
  assert.equal(taskSearch.data.tasks.length, 1);

  console.log('8. Verifying dashboard analytics & demo workspace...');
  const dash = await api('/dashboard', { token: demoToken });
  assert.equal(dash.status, 200);
  assert.ok(dash.data.stats.total_tasks >= 10);
  assert.equal(dash.data.weeklyProductivity.length, 7);

  console.log('9. Testing notifications & settings...');
  const notifs = await api('/notifications', { token });
  assert.equal(notifs.status, 200);
  assert.ok(notifs.data.notifications.length >= 1);

  const settingsUpd = await api('/settings', {
    method: 'PUT',
    token,
    body: { theme: 'dark', notify_weekly_digest: true },
  });
  assert.equal(settingsUpd.status, 200);
  assert.equal(settingsUpd.data.user.theme, 'dark');

  console.log('10. Testing AI Smart Planner status & validation...');
  const aiStatus = await api('/ai/status', { token });
  assert.equal(aiStatus.status, 200);
  assert.equal(aiStatus.data.model, 'gemini-4-hydrogen');

  console.log('11. Deleting test task and project...');
  const delTask = await api(`/tasks/${taskId}`, { method: 'DELETE', token });
  assert.equal(delTask.status, 200);
  const delProj = await api(`/projects/${projectId}`, { method: 'DELETE', token });
  assert.equal(delProj.status, 200);

  console.log('ALL E2E CHECKS PASSED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error('E2E verification failed:', err);
  process.exit(1);
});
