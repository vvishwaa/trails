const ATTIO_API_BASE = 'https://api.attio.com/v2';

// Attio API keys are created under Workspace Settings > API & Webhooks.
export async function getAttioStatus() {
  const apiKey = process.env.ATTIO_API_KEY;
  if (!apiKey) {
    return { name: 'Attio', configured: false };
  }

  try {
    const res = await fetch(`${ATTIO_API_BASE}/objects`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });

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

    return {
      name: 'Attio',
      configured: true,
      connected: true,
      sample: objects.slice(0, 5).map((o) => ({
        id: o.id?.object_id,
        name: o.plural_noun ?? o.api_slug,
      })),
    };
  } catch (err) {
    return { name: 'Attio', configured: true, connected: false, error: err.message };
  }
}
