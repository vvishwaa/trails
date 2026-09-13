const LINEAR_API_URL = 'https://api.linear.app/graphql';

const SAMPLE_QUERY = `
  query DashboardSample {
    viewer {
      id
      name
      email
    }
    issues(first: 50, orderBy: updatedAt) {
      nodes {
        id
        title
        state {
          name
          type
        }
      }
    }
  }
`;

// Linear personal API keys go in the Authorization header as-is (no "Bearer" prefix).
// Settings > API > Personal API keys.
export async function getLinearStatus() {
  const apiKey = process.env.LINEAR_API_KEY;
  if (!apiKey) {
    return { name: 'Linear', configured: false };
  }

  try {
    const res = await fetch(LINEAR_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: apiKey,
      },
      body: JSON.stringify({ query: SAMPLE_QUERY }),
      cache: 'no-store',
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok || body.errors) {
      return {
        name: 'Linear',
        configured: true,
        connected: false,
        error: body.errors?.[0]?.message ?? `${res.status} ${res.statusText}`,
      };
    }

    const nodes = body.data?.issues?.nodes ?? [];
    const openCount = nodes.filter(
      (issue) => !['completed', 'canceled'].includes(issue.state?.type)
    ).length;

    return {
      name: 'Linear',
      configured: true,
      connected: true,
      metrics: [
        { label: 'Open issues (first 50)', value: openCount },
        { label: 'Total fetched', value: nodes.length },
      ],
      sample: nodes.slice(0, 5).map((issue) => ({
        id: issue.id,
        title: issue.title,
        state: issue.state?.name,
      })),
    };
  } catch (err) {
    return { name: 'Linear', configured: true, connected: false, error: err.message };
  }
}
