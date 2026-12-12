import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type ArticleStatType = 'lesson' | 'essay' | 'dictation';

const COLLECTION_NAME = 'articleStats';
const LOCAL_CACHE_KEY = 'khmer_article_read_counts_cache';
const SESSION_READ_KEY = 'khmer_session_read_articles';
const ARTICLE_ID_REGEX = /^(lesson|essay|dictation)_[a-zA-Z0-9_-]+$/;
const MAX_ID_LENGTH = 120;
const MAX_READ_COUNT = 100_000_000;

const inMemorySessionReads = new Set<string>();

export function getArticleStatId(
  type: ArticleStatType,
  rawId: string | number
): string {
  const sanitized = String(rawId)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  const fullId = `${type}_${sanitized}`.slice(0, MAX_ID_LENGTH);
  if (!ARTICLE_ID_REGEX.test(fullId)) {
    throw new Error(`Invalid article stat ID: ${fullId}`);
  }
  return fullId;
}

export function readCachedArticleCounts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (
        ARTICLE_ID_REGEX.test(key) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val >= 0
      ) {
        clean[key] = Math.floor(val);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function writeCachedArticleCounts(counts: Record<string, number>): void {
  try {
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(counts));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasReadArticleInSession(statId: string): boolean {
  if (inMemorySessionReads.has(statId)) return true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_READ_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(statId);
  } catch {
    return false;
  }
}

export function markArticleReadInSession(statId: string): void {
  inMemorySessionReads.add(statId);
  try {
    const raw = window.sessionStorage.getItem(SESSION_READ_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    const next = Array.isArray(list)
      ? Array.from(new Set([...list, statId]))
      : [statId];
    window.sessionStorage.setItem(SESSION_READ_KEY, JSON.stringify(next));
  } catch {
    // Ignore sessionStorage errors
  }
}

export async function fetchAllArticleReadCounts(): Promise<
  Record<string, number>
> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('readCount', '>=', 0),
      limit(500)
    );
    const snapshot = await getDocs(q);
    const counts: Record<string, number> = {};
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        ARTICLE_ID_REGEX.test(docSnap.id) &&
        typeof data.readCount === 'number' &&
        Number.isFinite(data.readCount) &&
        data.readCount >= 0
      ) {
        counts[docSnap.id] = Math.floor(data.readCount);
      }
    });
    return counts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function incrementArticleReadCount(
  type: ArticleStatType,
  rawId: string | number
): Promise<number> {
  const articleId = getArticleStatId(type, rawId);
  const docPath = `${COLLECTION_NAME}/${articleId}`;
  const docRef = doc(db, COLLECTION_NAME, articleId);

  try {
    const nextCount = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(docRef);
      if (!snap.exists()) {
        transaction.set(docRef, {
          articleId,
          articleType: type,
          readCount: 1,
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const currentRaw = snap.data().readCount;
      const currentCount =
        typeof currentRaw === 'number' && Number.isFinite(currentRaw)
          ? Math.max(0, Math.floor(currentRaw))
          : 0;
      if (currentCount >= MAX_READ_COUNT) {
        return currentCount;
      }
      const updated = currentCount + 1;
      transaction.update(docRef, {
        readCount: updated,
        updatedAt: serverTimestamp(),
      });
      return updated;
    });
    return nextCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
