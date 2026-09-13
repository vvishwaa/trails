const ASANA_API_BASE = 'https://app.asana.com/api/1.0';

// Asana personal access tokens: My Settings > Apps > Manage Developer Apps.
export async function getAsanaStatus() {
  const token = process.env.ASANA_ACCESS_TOKEN;
  if (!token) {
    return { name: 'Asana', configured: false };
  }

  const headers = { Authorization: `Bearer ${token}` };

  try {
    const res = await fetch(`${ASANA_API_BASE}/workspaces`, { headers, cache: 'no-store' });
    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        name: 'Asana',
        configured: true,
        connected: false,
        error: body.errors?.[0]?.message ?? `${res.status} ${res.statusText}`,
      };
    }

    const workspaces = body.data ?? [];
    const metrics = [{ label: 'Workspaces', value: workspaces.length }];

    // Simple sample metric: incomplete tasks assigned to the token's owner,
    // scoped to the first workspace (completed_since=now is Asana's trick
    // for "incomplete only").
    if (workspaces[0]?.gid) {
      const tasksRes = await fetch(
        `${ASANA_API_BASE}/tasks?assignee=me&workspace=${workspaces[0].gid}&completed_since=now&limit=100`,
        { headers, cache: 'no-store' }
      );
      if (tasksRes.ok) {
        const tasksBody = await tasksRes.json().catch(() => ({}));
        metrics.push({ label: 'My open tasks', value: (tasksBody.data ?? []).length });
      }
    }

    return {
      name: 'Asana',
      configured: true,
      connected: true,
      metrics,
      sample: workspaces.slice(0, 5).map((workspace) => ({
        id: workspace.gid,
        name: workspace.name,
      })),
    };
  } catch (err) {
    return { name: 'Asana', configured: true, connected: false, error: err.message };
  }
}
