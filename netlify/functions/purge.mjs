import { makeServer } from '../../lib/server.js';
import { blobStore } from '../../lib/store.js';
export default async () => { console.log('지운 방', await makeServer({ store: blobStore() }).purge()); };
export const config = { schedule: '@daily' };
