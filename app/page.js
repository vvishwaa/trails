import { getAllIntegrationStatuses } from '@/lib/integrations';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const initialStatuses = await getAllIntegrationStatuses();
  return <DashboardClient initialStatuses={initialStatuses} />;
}
