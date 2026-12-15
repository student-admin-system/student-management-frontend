import type { Student, Subject } from './types';

export interface CachedStudentsPage {
  data: Student[];
  total: number;
  totalPages: number;
  fetchedAt: number;
}

interface CachedSubjects {
  data: Subject[];
  fetchedAt: number;
}

const DEFAULT_TTL_MS = 2 * 60 * 1000;
const MAX_CACHED_QUERIES = 30;

const studentsPages = new Map<string, CachedStudentsPage>();
let cachedSubjects: CachedSubjects | null = null;
let directoryCacheVersion = 0;

export function getDirectoryCacheVersion(): number {
  return directoryCacheVersion;
}

export function getCachedStudentsPage(
  queryKey: string,
  ttlMs = DEFAULT_TTL_MS
): CachedStudentsPage | null {
  const entry = studentsPages.get(queryKey);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > ttlMs) {
    studentsPages.delete(queryKey);
    return null;
  }
  return entry;
}

export function setCachedStudentsPage(
  queryKey: string,
  value: Omit<CachedStudentsPage, 'fetchedAt'>,
  expectedVersion = directoryCacheVersion
): void {
  if (expectedVersion !== directoryCacheVersion) return;
  if (studentsPages.size >= MAX_CACHED_QUERIES && !studentsPages.has(queryKey)) {
    const oldestKey = studentsPages.keys().next().value;
    if (oldestKey !== undefined) {
      studentsPages.delete(oldestKey);
    }
  }
  studentsPages.set(queryKey, {
    ...value,
    fetchedAt: Date.now(),
  });
}

export function getCachedSubjects(ttlMs = DEFAULT_TTL_MS): Subject[] | null {
  if (!cachedSubjects) return null;
  if (Date.now() - cachedSubjects.fetchedAt > ttlMs) {
    cachedSubjects = null;
    return null;
  }
  return cachedSubjects.data;
}

export function setCachedSubjects(data: Subject[], expectedVersion = directoryCacheVersion): void {
  if (expectedVersion !== directoryCacheVersion) return;
  cachedSubjects = {
    data,
    fetchedAt: Date.now(),
  };
}

export function invalidateStudentsCache(): void {
  studentsPages.clear();
}

export function invalidateSubjectsCache(): void {
  cachedSubjects = null;
}

export function clearStudentsDirectoryCache(): void {
  directoryCacheVersion += 1;
  studentsPages.clear();
  cachedSubjects = null;
}

export function invalidateDirectoryCacheForMutation(endpoint: string): void {
  if (
    endpoint.startsWith('/api/students') ||
    endpoint.startsWith('/api/payments') ||
    endpoint.startsWith('/api/charges') ||
    endpoint.startsWith('/api/billing') ||
    endpoint.startsWith('/api/attendance')
  ) {
    invalidateStudentsCache();
  }
  if (endpoint.startsWith('/api/subjects')) {
    invalidateSubjectsCache();
    invalidateStudentsCache();
  }
}
