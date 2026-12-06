import {
  createEmptyDailyStats,
  createInitialPlayerStats,
  DEFAULT_SETTINGS,
  getLocalDateKey,
} from './xpSystem.js';

const KEYS = {
  PLAYERS: 'rlf_players_v1',
  SESSION: 'rlf_session_v1',
  STATS_PREFIX: 'rlf_stats_v1_',
  SETTINGS_PREFIX: 'rlf_settings_v1_',
  FALLBACK_WORKOUTS: 'rlf_workouts_fallback_v1',
};

const DB_NAME = 'RealLifeFitnessRPG_DB';
const DB_VERSION = 1;
const STORE_WORKOUTS = 'workouts';

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getStoredPlayers() {
  return safeRead(KEYS.PLAYERS, []);
}

export function saveStoredPlayers(players) {
  safeWrite(KEYS.PLAYERS, players);
}

export function getActiveSessionPlayerId() {
  return safeRead(KEYS.SESSION, null);
}

export function setActiveSessionPlayerId(playerId) {
  if (!playerId) {
    localStorage.removeItem(KEYS.SESSION);
  } else {
    safeWrite(KEYS.SESSION, playerId);
  }
}

export function getPlayerStats(playerId) {
  if (!playerId) return createInitialPlayerStats();
  const base = createInitialPlayerStats();
  const saved = safeRead(`${KEYS.STATS_PREFIX}${playerId}`, null);
  if (!saved) return base;

  const todayKey = getLocalDateKey();
  const daily =
    saved.daily && saved.daily.dateKey === todayKey
      ? { ...createEmptyDailyStats(todayKey), ...saved.daily }
      : createEmptyDailyStats(todayKey);

  return {
    ...base,
    ...saved,
    daily,
    unlockedAchievements: Array.isArray(saved.unlockedAchievements) ? saved.unlockedAchievements : [],
    activeDates: Array.isArray(saved.activeDates) ? saved.activeDates : [],
    awardedActivityIds: Array.isArray(saved.awardedActivityIds) ? saved.awardedActivityIds : [],
  };
}

export function savePlayerStats(playerId, stats) {
  if (!playerId) return;
  safeWrite(`${KEYS.STATS_PREFIX}${playerId}`, stats);
}

export function getPlayerSettings(playerId) {
  if (!playerId) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...safeRead(`${KEYS.SETTINGS_PREFIX}${playerId}`, {}) };
}

export function savePlayerSettings(playerId, settings) {
  if (!playerId) return;
  safeWrite(`${KEYS.SETTINGS_PREFIX}${playerId}`, settings);
}

export function generateUniquePlayerId(existingPlayers = []) {
  const existingIds = new Set(existingPlayers.map((p) => p.playerId));
  let candidate = '';
  do {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    candidate = `RLF-${code}`;
  } while (existingIds.has(candidate));
  return candidate;
}

/**
 * Demo credential encoding for LocalStorage-only profiles (not secure auth).
 */
export function encodeDemoSecret(password) {
  return btoa(unescape(encodeURIComponent(`rlf_demo:${password}`)));
}

export function isIndexedDbSupported() {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_WORKOUTS)) {
        const store = db.createObjectStore(STORE_WORKOUTS, { keyPath: 'id' });
        store.createIndex('playerId', 'playerId', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveWorkoutRecord(record) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKOUTS, 'readwrite');
      tx.objectStore(STORE_WORKOUTS).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(record);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const existing = safeRead(KEYS.FALLBACK_WORKOUTS, []).filter((w) => w.id !== record.id);
    existing.unshift(record);
    safeWrite(KEYS.FALLBACK_WORKOUTS, existing);
    return record;
  }
}

export async function getWorkoutsByPlayer(playerId) {
  if (!playerId) return [];
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKOUTS, 'readonly');
      const request = tx.objectStore(STORE_WORKOUTS).index('playerId').getAll(playerId);
      request.onsuccess = () => {
        db.close();
        const sorted = (request.result || []).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        resolve(sorted);
      };
      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  } catch {
    return safeRead(KEYS.FALLBACK_WORKOUTS, [])
      .filter((w) => w.playerId === playerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export async function deleteWorkoutsByPlayer(playerId) {
  if (!playerId) return;
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKOUTS, 'readwrite');
      const request = tx
        .objectStore(STORE_WORKOUTS)
        .index('playerId')
        .openCursor(IDBKeyRange.only(playerId));
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const remaining = safeRead(KEYS.FALLBACK_WORKOUTS, []).filter((w) => w.playerId !== playerId);
    safeWrite(KEYS.FALLBACK_WORKOUTS, remaining);
  }
}

export async function importWorkoutsForPlayer(playerId, workouts = []) {
  if (!playerId || !Array.isArray(workouts)) return;
  for (const item of workouts) {
    if (item && item.id) {
      await saveWorkoutRecord({ ...item, playerId });
    }
  }
}

export async function removeStoredPlayerData(playerId) {
  if (!playerId) return;
  localStorage.removeItem(`${KEYS.STATS_PREFIX}${playerId}`);
  localStorage.removeItem(`${KEYS.SETTINGS_PREFIX}${playerId}`);
  if (getActiveSessionPlayerId() === playerId) {
    setActiveSessionPlayerId(null);
  }
  await deleteWorkoutsByPlayer(playerId);
}

export async function clearAllLocalLogins(playerIds = []) {
  for (const id of playerIds) {
    localStorage.removeItem(`${KEYS.STATS_PREFIX}${id}`);
    localStorage.removeItem(`${KEYS.SETTINGS_PREFIX}${id}`);
    await deleteWorkoutsByPlayer(id);
  }
  localStorage.removeItem(KEYS.PLAYERS);
  localStorage.removeItem(KEYS.SESSION);
}
