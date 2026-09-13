const PYLON_API_BASE = 'https://api.usepylon.com';

// Pylon API keys are created under Settings > API Keys.
export async function getPylonStatus() {
  const apiKey = process.env.PYLON_API_KEY;
  if (!apiKey) {
    return { name: 'Pylon', configured: false };
  }

  try {
    const res = await fetch(`${PYLON_API_BASE}/issues?limit=50`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        name: 'Pylon',
        configured: true,
        connected: false,
        error: body?.message ?? `${res.status} ${res.statusText}`,
      };
    }

    const issues = body.data ?? [];
    const openCount = issues.filter((issue) => issue.state?.toLowerCase() !== 'closed').length;

    return {
      name: 'Pylon',
      configured: true,
      connected: true,
      metrics: [
        { label: 'Open issues (first 50)', value: openCount },
        { label: 'Total fetched', value: issues.length },
      ],
      sample: issues.slice(0, 5).map((issue) => ({
        id: issue.id,
        title: issue.title,
        state: issue.state,
      })),
    };
  } catch (err) {
    return { name: 'Pylon', configured: true, connected: false, error: err.message };
  }
}
