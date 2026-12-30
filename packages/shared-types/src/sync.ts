export type SyncStatus = "synced" | "synchronizing" | "offline_pending";

export interface OfflineMutation {
  operationId: string;
  idempotencyKey: string;
  collection: string;
  docId: string;
  action: "set" | "update" | "delete";
  payload?: Record<string, unknown>;
  createdAt: string;
  retryCount: number;
}

export interface SyncHealthSnapshot {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastLatencyMs: number | null;
  lastOperationSummary: string | null;
  online: boolean;
}
