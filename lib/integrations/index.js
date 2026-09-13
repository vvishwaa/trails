import { getAttioStatus } from './attio';
import { getPylonStatus } from './pylon';
import { getLinearStatus } from './linear';
import { getAsanaStatus } from './asana';

export async function getAllIntegrationStatuses() {
  const [attio, pylon, linear, asana] = await Promise.all([
    getAttioStatus(),
    getPylonStatus(),
    getLinearStatus(),
    getAsanaStatus(),
  ]);

  return { attio, pylon, linear, asana };
}
