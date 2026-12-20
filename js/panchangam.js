/**
 * Complete Daily Tamil Panchangam calculator.
 * Combines sunrise-based Tithi, Nakshatra, Yoga, Karana, Rashis,
 * full-day transitions, Sun/Moon rise/set, Muhurta timings (Rahu Kalam,
 * Yamagandam, Kuligai, Nalla Neram, Abhijit, Pradosha Kalam, Nishita Kalam),
 * exact Tamil solar date, and astronomically derived festivals/observances.
 */

import {
  siderealLongitude,
  ayanamsa as computeAyanamsa,
  sunTimesForDate,
  moonTimesForDate,
  computeMuhurtaTimings,
} from './astronomy.js';
import { getTithi, getTithisInWindow } from './tithi.js';
import { getNakshatra, getNakshatrasInWindow, getRashi } from './nakshatra.js';
import { getYoga } from './yoga.js';
import { getKarana, getKaranasInWindow } from './karana.js';
import { tamilDateForTuple, tamilWeekdays, tamilWeekdaysShort } from './tamil-calendar.js';
import { getEventsForDateKey } from './festival-engine.js';
import {
  DEFAULT_TZ,
  dateKey,
  addDaysToKey,
  parseDateKey,
  zonedInstant,
} from './date-utils.js';
import { panchangamCache } from './storage.js';

/**
 * Full daily Panchangam for a civil calendar day (year, month0, day) at location.
 * Uses local sunrise as the reference epoch (traditional Udaya Panchangam).
 */
export function getPanchangamForTuple(year, month0, day, location, options = {}) {
  const ayanamsaSystem = options.ayanamsa || 'lahiri';
  const sankramanaRule = options.sankramanaRule || 'sunset';
  const ekadashiTradition = options.ekadashiTradition || 'smarta';
  const tz = location.timezone || DEFAULT_TZ;
  const k = dateKey(year, month0, day);
  const cacheKey = `${k}|${location.lat.toFixed(4)}|${location.lon.toFixed(4)}|${tz}|${ayanamsaSystem}|${sankramanaRule}|${ekadashiTradition}`;

  const cached = panchangamCache.get(cacheKey);
  if (cached) return cached;

  const sun = sunTimesForDate(year, month0, day, location);
  const moon = moonTimesForDate(year, month0, day, location);
  const nextP = parseDateKey(addDaysToKey(k, 1));
  const nextSun = sunTimesForDate(nextP.year, nextP.month0, nextP.day, location);

  // Reference instant = local sunrise (Udaya). Fallback to 06:00 local if polar.
  const refInstant = sun.sunrise || zonedInstant(year, month0, day, 6, 0, 0, tz);
  const dayStart = zonedInstant(year, month0, day, 0, 0, 0, tz);
  const dayEnd = zonedInstant(year, month0, day, 23, 59, 59, tz);

  // Weekday of the civil date
  const weekday = new Date(Date.UTC(year, month0, day)).getUTCDay();

  // Primary elements at sunrise
  const tithi = getTithi(refInstant);
  const nakshatra = getNakshatra(refInstant, ayanamsaSystem);
  const yoga = getYoga(refInstant, ayanamsaSystem);
  const karana = getKarana(refInstant);

  // All transitions occurring across the civil day (for detailed display)
  const tithisDay = options.includeTransitions === false ? [tithi] : getTithisInWindow(refInstant, nextSun.sunrise || dayEnd);
  const nakshatrasDay = options.includeTransitions === false ? [nakshatra] : getNakshatrasInWindow(refInstant, nextSun.sunrise || dayEnd, ayanamsaSystem);
  const karanasDay = options.includeTransitions === false ? [karana] : getKaranasInWindow(refInstant, nextSun.sunrise || dayEnd);

  // Sidereal Rashis at sunrise
  const sunLon = siderealLongitude(refInstant, 'Sun', ayanamsaSystem);
  const moonLon = siderealLongitude(refInstant, 'Moon', ayanamsaSystem);
  const sunRashi = getRashi(sunLon);
  const moonRashi = getRashi(moonLon);
  const ayanamsaValue = computeAyanamsa(refInstant, ayanamsaSystem);

  // Solar Tamil calendar date
  const tamil = tamilDateForTuple(year, month0, day, location, ayanamsaSystem, sankramanaRule);

  // Muhurta & inauspicious timings computed from local sunrise/sunset
  const timings = computeMuhurtaTimings(weekday, sun.sunrise, sun.sunset, nextSun.sunrise);

  // Exact festival & observance list for this date
  const events = getEventsForDateKey(k, location, {
    ayanamsa: ayanamsaSystem,
    sankramanaRule,
    ekadashiTradition,
  });

  const result = {
    dateKey: k,
    year,
    month0,
    day,
    weekday,
    weekdayTamil: tamilWeekdays[weekday],
    weekdayTamilShort: tamilWeekdaysShort[weekday],
    referenceInstant: refInstant,
    dayStart,
    dayEnd,
    location: { ...location, timezone: tz },
    ayanamsaSystem,
    ayanamsaValue,
    sankramanaRule,
    ekadashiTradition,
    tithi,
    tithisDay,
    nakshatra,
    nakshatrasDay,
    yoga,
    karana,
    karanasDay,
    sunRashi,
    moonRashi,
    sun: { ...sun, ...moon },
    timings,
    tamil,
    events,
  };

  panchangamCache.set(cacheKey, result);
  return result;
}

export function getPanchangam(date, location, options = {}) {
  return getPanchangamForTuple(date.getFullYear(), date.getMonth(), date.getDate(), location, options);
}

/**
 * Lightweight summary for fast monthly grid rendering (skips secondary transition loops).
 */
export function getDaySummary(year, month0, day, location, options = {}) {
  return getPanchangamForTuple(year, month0, day, location, { ...options, includeTransitions: true });
}
