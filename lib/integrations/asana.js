const ASANA_API_BASE = 'https://app.asana.com/api/1.0';

// Asana personal access tokens: My Settings > Apps > Manage Developer Apps.
export async function getAsanaStatus() {
  const token = process.env.ASANA_ACCESS_TOKEN;
  if (!token) {
    return { name: 'Asana', configured: false };
  }

  try {
    const res = await fetch(`${ASANA_API_BASE}/workspaces`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        name: 'Asana',
        configured: true,
        connected: false,
        error: body.errors?.[0]?.message ?? `${res.status} ${res.statusText}`,
      };
    }

    return {
      name: 'Asana',
      configured: true,
      connected: true,
      sample: (body.data ?? []).slice(0, 5).map((workspace) => ({
        id: workspace.gid,
        name: workspace.name,
      })),
    };
  } catch (err) {
    return { name: 'Asana', configured: true, connected: false, error: err.message };
  }
}
