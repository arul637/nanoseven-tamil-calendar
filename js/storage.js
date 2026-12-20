/**
 * Persistent preferences (localStorage) and in-memory calculation cache.
 * No backend or server database is used.
 */

const STORAGE_KEY = 'tamil-panchangam-settings-v2';

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  language: 'en',
  locationName: 'Chennai',
  customLocation: null,
  ayanamsa: 'lahiri',
  sankramanaRule: 'sunset', // 'sunset' (Tamil traditional / Thirukanitham) | 'midnight' | 'sunrise'
  ekadashiTradition: 'smarta', // 'smarta' | 'vaishnava'
  selectedYear: null,
  selectedMonth: null,
};

export function readSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partial) {
  try {
    const next = { ...readSettings(), ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return { ...DEFAULT_SETTINGS, ...partial };
  }
}

export function resetSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors (private mode, quota, etc.)
  }
  return { ...DEFAULT_SETTINGS };
}

/** Simple bounded LRU-style in-memory cache for astronomical computations. */
class BoundedCache {
  constructor(maxSize = 2500) {
    this.maxSize = maxSize;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }
  set(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, val);
    if (this.map.size > this.maxSize) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    return val;
  }
  clear() {
    this.map.clear();
  }
}

export const panchangamCache = new BoundedCache(3000);
export const ingressCache = new BoundedCache(500);
export const festivalYearCache = new BoundedCache(60);

export function clearCalculationCaches() {
  panchangamCache.clear();
  ingressCache.clear();
  festivalYearCache.clear();
}
