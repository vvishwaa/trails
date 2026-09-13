const ATTIO_API_BASE = 'https://api.attio.com/v2';

// Attio API keys are created under Workspace Settings > API & Webhooks.
export async function getAttioStatus() {
  const apiKey = process.env.ATTIO_API_KEY;
  if (!apiKey) {
    return { name: 'Attio', configured: false };
  }

  const headers = { Authorization: `Bearer ${apiKey}` };

  try {
    const res = await fetch(`${ATTIO_API_BASE}/objects`, { headers, cache: 'no-store' });
    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        name: 'Attio',
        configured: true,
        connected: false,
        error: body?.message ?? `${res.status} ${res.statusText}`,
      };
    }

    const objects = body.data ?? [];

    // Simple sample metric: how many company records the key can see (first page).
    let metrics = [];
    const companiesRes = await fetch(`${ATTIO_API_BASE}/objects/companies/records/query`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: 50 }),
      cache: 'no-store',
    });
    if (companiesRes.ok) {
      const companiesBody = await companiesRes.json().catch(() => ({}));
      metrics = [{ label: 'Companies (first 50)', value: (companiesBody.data ?? []).length }];
    }

    return {
      name: 'Attio',
      configured: true,
      connected: true,
      metrics,
      sample: objects.slice(0, 5).map((o) => ({
        id: o.id?.object_id,
        name: o.plural_noun ?? o.api_slug,
      })),
    };
  } catch (err) {
    return { name: 'Attio', configured: true, connected: false, error: err.message };
  }
}
