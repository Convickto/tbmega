import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { Participant, PaymentStatus, PoolConfig } from '../types/pool';
import { createId, getSeedPoolState } from '../utils/storage';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const POOL_DOC_PATH = 'pools/main';
export const PARTICIPANTS_COLLECTION_PATH = 'pools/main/participants';
export const POOL_TITLE_MIN = 2;
export const POOL_TITLE_MAX = 60;
export const DRAW_YEAR_PATTERN = /^[0-9]{4}$/;
export const QUOTA_MIN = 0.01;
export const QUOTA_MAX = 100000;
export const PARTICIPANT_NAME_MIN = 1;
export const PARTICIPANT_NAME_MAX = 60;
export const SHARES_MIN = 1;
export const SHARES_MAX = 99;
export const SORT_ORDER_MAX = 1000000;
export const MAX_PARTICIPANTS_QUERY = 500;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'daniel.cj.melo@gmail.com';

export function sanitizePoolTitle(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, POOL_TITLE_MAX);
}

export function sanitizeParticipantName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, PARTICIPANT_NAME_MAX);
}

export function clampShares(value: number): number {
  const safe = Number.isFinite(value) ? Math.floor(value) : SHARES_MIN;
  return Math.min(SHARES_MAX, Math.max(SHARES_MIN, safe));
}

export function clampQuotaValue(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(QUOTA_MAX, Math.max(QUOTA_MIN, rounded));
}

export function clampSortOrder(value: number): number {
  const safe = Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.min(SORT_ORDER_MAX, Math.max(0, safe));
}

export function sanitizeDrawYear(raw: string): string {
  const trimmed = raw.trim();
  return DRAW_YEAR_PATTERN.test(trimmed) ? trimmed : '2026';
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (
    user.emailVerified &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    // Non-admin users may receive permission denied if not matching own UID rules or offline
    return false;
  }
}

export function subscribePoolConfig(
  onData: (config: PoolConfig | null, exists: boolean) => void,
  onError: (err: unknown) => void
): () => void {
  const poolRef = doc(db, 'pools', 'main');
  return onSnapshot(
    poolRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null, false);
        return;
      }
      const data = snapshot.data();
      onData(
        {
          title:
            typeof data.title === 'string' && data.title.trim()
              ? data.title
              : 'Bolão Mega da Virada',
          drawYear:
            typeof data.drawYear === 'string' && DRAW_YEAR_PATTERN.test(data.drawYear)
              ? data.drawYear
              : '2026',
          quotaValue:
            typeof data.quotaValue === 'number' && Number.isFinite(data.quotaValue) && data.quotaValue > 0
              ? data.quotaValue
              : 20,
        },
        true
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, POOL_DOC_PATH);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeParticipants(
  onData: (participants: Participant[]) => void,
  onError: (err: unknown) => void
): () => void {
  const colRef = collection(db, 'pools', 'main', 'participants');
  const liveQuery = query(
    colRef,
    orderBy('sortOrder', 'asc'),
    limit(MAX_PARTICIPANTS_QUERY)
  );

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const items: Participant[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdTs = data.createdAt as Timestamp | undefined;
        const createdMs =
          createdTs && typeof createdTs.toMillis === 'function'
            ? createdTs.toMillis()
            : Date.now();
        const sortOrder =
          typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
            ? data.sortOrder
            : 0;
        return {
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          shares:
            typeof data.shares === 'number' && Number.isFinite(data.shares)
              ? data.shares
              : 1,
          status: data.status === 'paid' ? 'paid' : 'pending',
          sortOrder,
          createdAt: createdMs,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PARTICIPANTS_COLLECTION_PATH);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function savePoolConfig(
  config: PoolConfig,
  uid: string,
  poolExists: boolean
): Promise<void> {
  const title = sanitizePoolTitle(config.title);
  if (title.length < POOL_TITLE_MIN) {
    throw new Error('O nome do bolão precisa ter pelo menos 2 caracteres.');
  }
  const drawYear = sanitizeDrawYear(config.drawYear);
  const quotaValue = clampQuotaValue(config.quotaValue);
  const poolRef = doc(db, 'pools', 'main');

  try {
    if (poolExists) {
      await updateDoc(poolRef, {
        title,
        drawYear,
        quotaValue,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } else {
      await setDoc(poolRef, {
        title,
        drawYear,
        quotaValue,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      poolExists ? OperationType.UPDATE : OperationType.CREATE,
      POOL_DOC_PATH
    );
  }
}

export async function createParticipantDoc(
  name: string,
  shares: number,
  status: PaymentStatus,
  sortOrder: number,
  uid: string,
  explicitId?: string
): Promise<void> {
  const cleanName = sanitizeParticipantName(name);
  if (cleanName.length < PARTICIPANT_NAME_MIN) {
    throw new Error('Digite o nome do participante.');
  }
  const id = explicitId && /^[a-zA-Z0-9_-]+$/.test(explicitId) ? explicitId : createId();
  const docPath = `${PARTICIPANTS_COLLECTION_PATH}/${id}`;

  try {
    await setDoc(doc(db, 'pools', 'main', 'participants', id), {
      name: cleanName,
      shares: clampShares(shares),
      status: status === 'paid' ? 'paid' : 'pending',
      sortOrder: clampSortOrder(sortOrder),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function createParticipantsBulk(
  names: string[],
  startSortOrder: number,
  uid: string
): Promise<void> {
  if (names.length === 0) return;
  const batch = writeBatch(db);
  names.slice(0, 400).forEach((rawName, idx) => {
    const cleanName = sanitizeParticipantName(rawName);
    if (cleanName.length < PARTICIPANT_NAME_MIN) return;
    const id = createId();
    const ref = doc(db, 'pools', 'main', 'participants', id);
    batch.set(ref, {
      name: cleanName,
      shares: 1,
      status: 'pending',
      sortOrder: clampSortOrder(startSortOrder + idx),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PARTICIPANTS_COLLECTION_PATH);
  }
}

export async function updateParticipantFields(
  id: string,
  patch: Partial<Pick<Participant, 'name' | 'shares' | 'status'>>,
  uid: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  if (patch.name !== undefined) {
    const cleanName = sanitizeParticipantName(patch.name);
    if (cleanName.length < PARTICIPANT_NAME_MIN) {
      throw new Error('O nome não pode ficar vazio.');
    }
    payload.name = cleanName;
  }
  if (patch.shares !== undefined) {
    payload.shares = clampShares(patch.shares);
  }
  if (patch.status !== undefined) {
    payload.status = patch.status === 'paid' ? 'paid' : 'pending';
  }

  const docPath = `${PARTICIPANTS_COLLECTION_PATH}/${id}`;
  try {
    await updateDoc(doc(db, 'pools', 'main', 'participants', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteParticipantDoc(id: string): Promise<void> {
  const docPath = `${PARTICIPANTS_COLLECTION_PATH}/${id}`;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'pools', 'main', 'participants', id));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function resetAllParticipantStatuses(
  participants: Participant[],
  uid: string
): Promise<void> {
  const paidOnly = participants.filter((p) => p.status !== 'pending');
  if (paidOnly.length === 0) return;

  const batch = writeBatch(db);
  paidOnly.forEach((person) => {
    batch.update(doc(db, 'pools', 'main', 'participants', person.id), {
      status: 'pending',
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, PARTICIPANTS_COLLECTION_PATH);
  }
}

export async function clearAllParticipantDocs(
  participants: Participant[]
): Promise<void> {
  if (participants.length === 0) return;

  const batch = writeBatch(db);
  participants.forEach((person) => {
    batch.delete(doc(db, 'pools', 'main', 'participants', person.id));
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, PARTICIPANTS_COLLECTION_PATH);
  }
}

export async function seedInitialPoolToFirestore(
  uid: string,
  poolExists: boolean
): Promise<void> {
  const seed = getSeedPoolState();
  const batch = writeBatch(db);

  const poolRef = doc(db, 'pools', 'main');
  const poolPayload = {
    title: sanitizePoolTitle(seed.config.title),
    drawYear: sanitizeDrawYear(seed.config.drawYear),
    quotaValue: clampQuotaValue(seed.config.quotaValue),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  if (poolExists) {
    batch.update(poolRef, poolPayload);
  } else {
    batch.set(poolRef, poolPayload);
  }

  seed.participants.forEach((person, index) => {
    const ref = doc(db, 'pools', 'main', 'participants', person.id);
    batch.set(ref, {
      name: sanitizeParticipantName(person.name),
      shares: clampShares(person.shares),
      status: person.status,
      sortOrder: clampSortOrder(index + 1),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, POOL_DOC_PATH);
  }
}
