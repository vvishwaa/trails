import { getAllIntegrationStatuses } from '@/lib/integrations';

export async function GET() {
  const statuses = await getAllIntegrationStatuses();
  return Response.json(statuses);
}
