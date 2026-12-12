import { startUserSyncWorker } from "../utils/user-sync-queue";

export default defineNitroPlugin(() => {
  if (useRuntimeConfig().reviewPublicOnly) return;
  startUserSyncWorker();
});
