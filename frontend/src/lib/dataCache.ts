import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getAuthHeaders } from "@/lib/api";
import { toSLDate } from "@/lib/dates";

/**
 * Keeps the last answer of each GET request on the device, so that a screen opens
 * at once between two shops instead of loading everything again. The saved answer is
 * only shown first: it is always checked with the server in the background, and a
 * payment is checked against the server once more before it is saved.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const STORAGE_PREFIX = "lael-cache:";
/** How long a saved answer may still be shown while the new one is loading. */
const KEEP_MS = 30 * 60 * 1000;
/** An answer younger than this is not asked for again. */
const FRESH_MS = 30 * 1000;
/** Wait before the one automatic retry after a lost signal or a server error. */
const RETRY_MS = 1500;

interface CacheEntry {
  data?: any;
  text?: string;
  savedAt: number;
  refreshing: boolean;
  error: string | null;
}

const EMPTY: CacheEntry = { savedAt: 0, refreshing: false, error: null };

const entries = new Map<string, CacheEntry>();
const listeners = new Map<string, Set<() => void>>();
/** Addresses with answers that are too big for the phone's storage. */
const memoryOnly = new Set<string>();
const inFlight = new Map<string, Promise<boolean>>();
// Goes up whenever saved answers stop being valid, so that an answer that was
// requested before a payment or a logout is never saved after it
let generation = 0;

function currentUserId(): string | null {
  try {
    const text = localStorage.getItem("user") || sessionStorage.getItem("user");
    const user = text ? JSON.parse(text) : null;
    return user?.id || user?._id || null;
  } catch {
    return null;
  }
}

/** Saved answers live as long as the login: only "Remember me" outlives the tab. */
function cacheStorage(): Storage {
  return localStorage.getItem("token") ? localStorage : sessionStorage;
}

function storageKey(url: string): string {
  return `${STORAGE_PREFIX}${currentUserId()}:${url}`;
}

function removeStored(keep?: (key: string) => boolean) {
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of Object.keys(storage)) {
      if (key.startsWith(STORAGE_PREFIX) && !keep?.(key)) {
        storage.removeItem(key);
      }
    }
  }
}

function store(url: string, savedAt: number, text: string) {
  const key = storageKey(url);
  const value = `${savedAt}|${text}`;
  try {
    cacheStorage().setItem(key, value);
  } catch {
    // The phone's storage is full: make room once, otherwise go on without it
    try {
      removeStored();
      cacheStorage().setItem(key, value);
    } catch {
      removeStored((k) => k !== key);
    }
  }
}

/** Arrears and "due today" change at midnight, so yesterday's answer is never shown. */
function isExpired(savedAt: number): boolean {
  const age = Date.now() - savedAt;
  return age < 0 || age > KEEP_MS || toSLDate(savedAt) !== toSLDate();
}

function setEntry(url: string, entry: CacheEntry) {
  entries.set(url, entry);
  listeners.get(url)?.forEach((notify) => notify());
}

function getEntry(url: string): CacheEntry {
  const known = entries.get(url);
  if (known) return known;

  let entry = EMPTY;
  try {
    const key = storageKey(url);
    const value = cacheStorage().getItem(key);
    if (value) {
      const split = value.indexOf("|");
      const savedAt = Number(value.slice(0, split));
      const text = value.slice(split + 1);
      if (isExpired(savedAt)) cacheStorage().removeItem(key);
      else entry = { ...EMPTY, savedAt, text, data: JSON.parse(text) };
    }
  } catch {
    // An unreadable saved answer is the same as none
  }
  entries.set(url, entry);
  return entry;
}

/** One GET request, tried a second time when the signal or the server fails. */
async function getWithRetry(url: string, isOld: () => boolean): Promise<Response> {
  const get = () =>
    fetch(`${API_URL}${url}`, { headers: getAuthHeaders(), cache: "no-store" });
  try {
    const response = await get();
    if (response.status < 500 || isOld()) return response;
  } catch (error) {
    if (isOld()) throw error;
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  return get();
}

/** Asks the server again. Returns false when the answer could not be loaded. */
function refresh(url: string): Promise<boolean> {
  const running = inFlight.get(url);
  if (running) return running;

  const startedIn = generation;
  setEntry(url, { ...getEntry(url), refreshing: true });

  const request: Promise<boolean> = (async () => {
    try {
      const response = await getWithRetry(url, () => startedIn !== generation);
      const text = await response.text();
      if (startedIn !== generation) return false;
      const data = JSON.parse(text);
      const entry = getEntry(url);

      if (!response.ok) {
        const error = data.error || "Failed to load";
        const gone = [401, 403, 404].includes(response.status);
        if (gone) cacheStorage().removeItem(storageKey(url));
        setEntry(url, {
          ...(gone ? EMPTY : entry),
          refreshing: false,
          error,
        });
        return false;
      }

      const savedAt = Date.now();
      setEntry(url, {
        // Same answer, same object: nothing on the screen is reset
        data: entry.text === text ? entry.data : data,
        text,
        savedAt,
        refreshing: false,
        error: null,
      });
      if (!memoryOnly.has(url)) store(url, savedAt, text);
      return true;
    } catch {
      if (startedIn === generation) {
        setEntry(url, {
          ...getEntry(url),
          refreshing: false,
          error: "Could not reach the server",
        });
      }
      return false;
    }
  })();
  inFlight.set(url, request);
  void request.then(() => {
    if (inFlight.get(url) === request) inFlight.delete(url);
  });
  return request;
}

function refreshIfOld(url: string) {
  const entry = getEntry(url);
  if (entry.savedAt && isExpired(entry.savedAt)) setEntry(url, EMPTY);
  if (Date.now() - getEntry(url).savedAt > FRESH_MS) void refresh(url);
}

/**
 * Call after a payment: every saved balance is now old. Screens that are open load
 * again, everything else is forgotten.
 */
export function invalidateCache() {
  generation++;
  inFlight.clear();
  removeStored();
  for (const url of [...entries.keys()]) {
    if (listeners.get(url)?.size) void refresh(url);
    else entries.delete(url);
  }
}

/** Call at login and logout, so that one person's data is never shown to another. */
export function clearCache() {
  generation++;
  inFlight.clear();
  removeStored();
  for (const url of [...entries.keys()]) setEntry(url, EMPTY);
  entries.clear();
}

export interface CachedQuery<T> {
  data: T | undefined;
  /** Nothing to show yet. */
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  /** When the server last confirmed this data (ms), 0 when never. */
  savedAt: number;
  refresh: () => void;
}

/** GET request through the cache. Pass null to wait. The path starts after "/api". */
export function useCachedGet<T = any>(
  url: string | null,
  { persist = true }: { persist?: boolean } = {}
): CachedQuery<T> {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!url) return () => {};
      const set = listeners.get(url) || new Set();
      set.add(notify);
      listeners.set(url, set);
      return () => {
        set.delete(notify);
      };
    },
    [url]
  );
  const entry = useSyncExternalStore(
    subscribe,
    () => (url ? getEntry(url) : EMPTY),
    () => EMPTY
  );

  useEffect(() => {
    if (!url) return;
    if (!persist) memoryOnly.add(url);
    refreshIfOld(url);

    // The phone was in a pocket until this shop, or the signal is back
    const check = () => {
      if (document.visibilityState === "visible") refreshIfOld(url);
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
    };
  }, [url, persist]);

  return {
    data: entry.data,
    loading: entry.data === undefined && !entry.error,
    refreshing: entry.refreshing,
    error: entry.error,
    savedAt: entry.savedAt,
    refresh: useCallback(() => {
      if (url) void refresh(url);
    }, [url]),
  };
}

const subscribeNothing = () => () => {};

/** Id of the signed-in user, or null while the page is still starting. */
export function useCurrentUserId(): string | null {
  return useSyncExternalStore(subscribeNothing, currentUserId, () => null);
}

// The employee screens share these addresses, so each list is loaded only once
export const employeeCustomersUrl = (employeeId: string) =>
  `/customers?assignedEmployeeId=${employeeId}`;
export const employeeLoansUrl = (employeeId: string) =>
  `/loans?assignedEmployeeId=${employeeId}&include=schedule`;
export const employeeTodaysCollectionsUrl = (employeeId: string) =>
  `/collections?employeeId=${employeeId}&from=${toSLDate()}`;
