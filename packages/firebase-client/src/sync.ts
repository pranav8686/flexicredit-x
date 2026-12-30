import type {
  BudgetPlan,
  BusinessInvoiceRecord,
  ExpenseRecord,
  FamilyInvite,
  FamilyWorkspace,
  IncomeRecord,
  MockConsentRecord,
  NotificationItem,
  ObligationRecord,
  OfflineMutation,
  SavingsGoal,
  SyncHealthSnapshot,
  SyncStatus,
  UserProfile,
  VaultDocumentRecord,
} from "@flexicredit/shared-types";
import { createIdempotencyKey } from "@flexicredit/utilities";
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

const OFFLINE_QUEUE_KEY = "flexicredit_offline_mutation_queue_v1";

export class OfflineMutationQueue {
  constructor(private readonly storage: StorageAdapter) {}

  async list(): Promise<OfflineMutation[]> {
    try {
      const raw = await this.storage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as OfflineMutation[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async enqueue(mutation: Omit<OfflineMutation, "operationId" | "createdAt" | "retryCount">): Promise<OfflineMutation[]> {
    const current = await this.list();
    if (current.some((m) => m.idempotencyKey === mutation.idempotencyKey)) {
      return current;
    }
    const next: OfflineMutation = {
      ...mutation,
      operationId: createIdempotencyKey("mut"),
      createdAt: new Date().toISOString(),
      retryCount: 0,
    };
    const updated = [...current, next];
    await this.storage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updated));
    return updated;
  }

  async flush(db: Firestore, uid: string): Promise<{ flushed: number; remaining: number }> {
    const current = await this.list();
    if (current.length === 0) return { flushed: 0, remaining: 0 };

    const remaining: OfflineMutation[] = [];
    let flushed = 0;

    for (const op of current) {
      try {
        const ref = doc(db, "users", uid, op.collection, op.docId);
        if (op.action === "delete") {
          await deleteDoc(ref);
        } else {
          await setDoc(
            ref,
            {
              ...(op.payload ?? {}),
              idempotencyKey: op.idempotencyKey,
              serverUpdatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }
        flushed += 1;
      } catch {
        remaining.push({ ...op, retryCount: op.retryCount + 1 });
      }
    }

    await this.storage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    return { flushed, remaining: remaining.length };
  }
}

export interface UserCloudCollections {
  profile: UserProfile | null;
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  obligations: ObligationRecord[];
  savingsGoals: SavingsGoal[];
  budgets: BudgetPlan[];
  businessInvoices: BusinessInvoiceRecord[];
  vaultDocuments: VaultDocumentRecord[];
  consents: MockConsentRecord[];
  notifications: NotificationItem[];
}

export interface SyncSubscriptionCallbacks {
  onData: (partial: Partial<UserCloudCollections>) => void;
  onSyncHealth: (health: SyncHealthSnapshot) => void;
  onError: (err: Error) => void;
}

/**
 * Subscribes to all synchronized user Firestore collections using a single UID,
 * reporting explicit Synced / Synchronizing / Offline-Pending status and latency.
 */
export function subscribeUserWorkspace(
  db: Firestore,
  uid: string,
  callbacks: SyncSubscriptionCallbacks,
  getOnlineStatus: () => boolean = () => true,
  queue?: OfflineMutationQueue,
): Unsubscribe {
  let pendingFlags = new Set<string>();
  let lastWriteStartedAt: number | null = null;
  let lastLatencyMs: number | null = null;
  let lastSyncedAt: string | null = null;
  let lastOperationSummary: string | null = "Connected to Cloud Firestore";

  const emitHealth = async (sourceTag?: string) => {
    const online = getOnlineStatus();
    const queued = queue ? await queue.list() : [];
    let status: SyncStatus = "synced";
    if (!online || queued.length > 0) {
      status = "offline_pending";
    } else if (pendingFlags.size > 0) {
      status = "synchronizing";
    }

    if (status === "synced") {
      lastSyncedAt = new Date().toISOString();
      if (lastWriteStartedAt !== null) {
        lastLatencyMs = Math.max(12, Date.now() - lastWriteStartedAt);
        lastWriteStartedAt = null;
      }
      if (sourceTag) lastOperationSummary = sourceTag;
    }

    callbacks.onSyncHealth({
      status,
      pendingCount: queued.length + pendingFlags.size,
      lastSyncedAt,
      lastLatencyMs,
      lastOperationSummary,
      online,
    });
  };

  const unsubs: Unsubscribe[] = [];

  // 1. User Profile document
  unsubs.push(
    onSnapshot(
      doc(db, "users", uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.hasPendingWrites) {
          pendingFlags.add("profile");
          lastWriteStartedAt = lastWriteStartedAt ?? Date.now();
        } else {
          pendingFlags.delete("profile");
        }
        if (snap.exists()) {
          callbacks.onData({ profile: snap.data() as UserProfile });
        }
        void emitHealth("Profile synced");
      },
      (err) => callbacks.onError(err),
    ),
  );

  // 2. Subcollections
  const subSpecs: Array<{
    key: keyof Omit<UserCloudCollections, "profile">;
    col: string;
    orderField?: string;
  }> = [
    { key: "incomes", col: "income", orderField: "date" },
    { key: "expenses", col: "expenses", orderField: "date" },
    { key: "obligations", col: "obligations" },
    { key: "savingsGoals", col: "savingsGoals" },
    { key: "budgets", col: "budgets" },
    { key: "businessInvoices", col: "businessInvoices" },
    { key: "vaultDocuments", col: "vaultDocuments" },
    { key: "consents", col: "consents" },
    { key: "notifications", col: "notifications" },
  ];

  for (const spec of subSpecs) {
    const colRef = collection(db, "users", uid, spec.col);
    const q = spec.orderField ? query(colRef, orderBy(spec.orderField, "desc")) : query(colRef);

    unsubs.push(
      onSnapshot(
        q,
        { includeMetadataChanges: true },
        (snap) => {
          if (snap.metadata.hasPendingWrites) {
            pendingFlags.add(spec.col);
            lastWriteStartedAt = lastWriteStartedAt ?? Date.now();
          } else {
            pendingFlags.delete(spec.col);
          }
          const items = snap.docs.map((d) => ({ ...(d.data() as object), id: d.id }));
          callbacks.onData({ [spec.key]: items } as Partial<UserCloudCollections>);
          void emitHealth(`${spec.col} updated (${items.length})`);
        },
        (err) => callbacks.onError(err),
      ),
    );
  }

  return () => {
    for (const u of unsubs) u();
  };
}

export async function upsertUserSubdocument<T extends { id: string; idempotencyKey: string }>(
  db: Firestore,
  uid: string,
  collectionName: string,
  record: T,
  queue?: OfflineMutationQueue,
  isOnline: boolean = true,
): Promise<{ queuedOffline: boolean }> {
  if (!isOnline && queue) {
    await queue.enqueue({
      idempotencyKey: record.idempotencyKey,
      collection: collectionName,
      docId: record.id,
      action: "set",
      payload: record as unknown as Record<string, unknown>,
    });
    return { queuedOffline: true };
  }

  const ref = doc(db, "users", uid, collectionName, record.id);
  await setDoc(
    ref,
    {
      ...record,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  return { queuedOffline: false };
}

export async function deleteUserSubdocument(
  db: Firestore,
  uid: string,
  collectionName: string,
  docId: string,
  queue?: OfflineMutationQueue,
  isOnline: boolean = true,
): Promise<{ queuedOffline: boolean }> {
  if (!isOnline && queue) {
    await queue.enqueue({
      idempotencyKey: createIdempotencyKey(`del_${collectionName}_${docId}`),
      collection: collectionName,
      docId,
      action: "delete",
    });
    return { queuedOffline: true };
  }

  await deleteDoc(doc(db, "users", uid, collectionName, docId));
  return { queuedOffline: false };
}

export async function upsertUserWorkspaceExtras(
  db: Firestore,
  uid: string,
  extrasPayload: Record<string, unknown>,
): Promise<void> {
  await setDoc(
    doc(db, "users", uid, "preferences", "workspace_extras"),
    {
      ...extrasPayload,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export function subscribeUserWorkspaceExtras(
  db: Firestore,
  uid: string,
  onExtras: (data: Record<string, unknown>) => void,
): Unsubscribe {
  return onSnapshot(doc(db, "users", uid, "preferences", "workspace_extras"), (snap) => {
    if (snap.exists()) {
      onExtras(snap.data() as Record<string, unknown>);
    }
  });
}

export function subscribeFamilyWorkspaces(
  db: Firestore,
  uid: string,
  onWorkspaces: (items: FamilyWorkspace[]) => void,
): Unsubscribe {
  const q = query(collection(db, "familyWorkspaces"), where("memberUids", "array-contains", uid));
  return onSnapshot(q, (snap) => {
    onWorkspaces(snap.docs.map((d) => ({ ...(d.data() as FamilyWorkspace), id: d.id })));
  });
}

export async function saveFamilyWorkspaceCloud(db: Firestore, ws: FamilyWorkspace): Promise<void> {
  const memberUids = Array.from(new Set([ws.ownerUid, ...Object.keys(ws.members)]));
  await setDoc(
    doc(db, "familyWorkspaces", ws.id),
    {
      ...ws,
      memberUids,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function registerFamilyInviteCloud(
  db: Firestore,
  ws: FamilyWorkspace,
  invite: FamilyInvite,
): Promise<void> {
  await setDoc(doc(db, "familyInviteIndex", invite.code), {
    workspaceId: ws.id,
    ownerUid: ws.ownerUid,
    role: invite.role,
    expiresAt: invite.expiresAt,
    createdAt: serverTimestamp(),
  });
  await saveFamilyWorkspaceCloud(db, ws);
}

export async function acceptFamilyInviteCloud(
  db: Firestore,
  code: string,
  joiningUser: { uid: string; displayName: string; email?: string | null },
): Promise<FamilyWorkspace | null> {
  const norm = code.trim().toUpperCase();
  const idxSnap = await getDoc(doc(db, "familyInviteIndex", norm));
  if (!idxSnap.exists()) return null;
  const idx = idxSnap.data() as { workspaceId: string; role: "editor" | "viewer"; expiresAt: string };
  if (Date.parse(idx.expiresAt) < Date.now()) return null;

  const wsRef = doc(db, "familyWorkspaces", idx.workspaceId);
  const memberEntry = {
    uid: joiningUser.uid,
    displayName: joiningUser.displayName,
    ...(joiningUser.email ? { email: joiningUser.email } : {}),
    role: idx.role,
    joinedAt: new Date().toISOString(),
  };

  // Fetch current doc once member joins (or update directly with acceptedInviteCode for rules verification)
  await setDoc(
    wsRef,
    {
      memberUids: arrayUnion(joiningUser.uid),
      acceptedInviteCode: norm,
      members: {
        [joiningUser.uid]: memberEntry,
      },
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
  const updatedSnap = await getDoc(wsRef);
  return updatedSnap.exists() ? (updatedSnap.data() as FamilyWorkspace) : null;
}
