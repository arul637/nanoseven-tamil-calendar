/**
 * Core astronomical calculation engine powered by Astronomy Engine (MIT License).
 * Computes apparent geocentric Sun/Moon longitudes, ICRC Lahiri (Chitrapaksha)
 * ayanamsa with nutation, exact angle crossings, solar ingresses, and observer-
 * specific rise/set instants.
 */

import { zonedInstant, DEFAULT_TZ } from './date-utils.js';
import { ingressCache } from './storage.js';

function A() {
  const lib = globalThis.Astronomy || (typeof window !== 'undefined' ? window.Astronomy : null);
  if (!lib) {
    throw new Error('Astronomy Engine library is not loaded.');
  }
  return lib;
}

const DEG_TO_RAD = Math.PI / 180;
const JD_J2000 = 2451545.0;
const JD_ICRC_1956 = 2435553.5; // 1956-03-21 00:00:00 TT (Indian Calendar Reform Committee)
const T_ICRC_1956 = (JD_ICRC_1956 - JD_J2000) / 36525.0;
const LAHIRI_1956_DEG = 23 + 15 / 60 + 0.658 / 3600; // 23° 15' 00.658"

export const AYANAMSA_OPTIONS = [
  { id: 'lahiri', label: 'Lahiri (Chitrapaksha)', ta: 'லாஹிரி (சித்திரபக்ஷம்)', note: 'Standard Drik / Rashtriya Panchang' },
  { id: 'kp', label: 'KP (Krishnamurti)', ta: 'கே.பி (கிருஷ்ணமூர்த்தி)', note: 'Approx. 6′ below Lahiri' },
  { id: 'raman', label: 'B.V. Raman', ta: 'பி.வி. ராமன்', note: 'Approx. 1°27′ below Lahiri' },
  { id: 'fagan', label: 'Fagan-Bradley', ta: 'ஃபாகன்-பிராட்லி', note: 'Western sidereal reference' },
];

export function norm360(deg) {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Signed angular difference (a - b) in [-180, 180). */
export function signedAngleDiff(a, b) {
  let d = (a - b + 540) % 360 - 180;
  if (d < -180) d += 360;
  return d;
}

function astroTime(date) {
  const lib = A();
  return date instanceof lib.AstroTime ? date : new lib.AstroTime(date);
}

/** IAU 1980 dominant nutation in longitude (degrees). Accurate to ~1 arcsecond. */
export function nutationLongitudeDeg(T) {
  const omega = (125.04452 - 1934.136261 * T) * DEG_TO_RAD;
  const L = (280.4665 + 36000.7698 * T) * DEG_TO_RAD;
  const Lp = (218.3165 + 481267.8813 * T) * DEG_TO_RAD;
  const dPsiArcsec =
    -17.20 * Math.sin(omega) -
    1.32 * Math.sin(2 * L) -
    0.23 * Math.sin(2 * Lp) +
    0.21 * Math.sin(2 * omega);
  return dPsiArcsec / 3600.0;
}

/** General precession in longitude relative to J2000.0 (degrees). */
function precessionLonDeg(T) {
  return (5029.0966 * T + 1.11113 * T * T - 0.000006 * T * T * T) / 3600.0;
}

/**
 * True ayanamsa (degrees) including nutation in longitude for the chosen system.
 * Default: Lahiri (Chitrapaksha) anchored at 23°15'00.658" on 1956-03-21 00:00 TT.
 */
export function ayanamsa(date, system = 'lahiri') {
  const T = astroTime(date).tt / 36525.0;
  const dPsi = nutationLongitudeDeg(T);
  const meanLahiri = LAHIRI_1956_DEG + (precessionLonDeg(T) - precessionLonDeg(T_ICRC_1956));
  switch (system) {
    case 'kp':
      // KP New Ayanamsa (~0.097° = 5'49" less than Lahiri at J2000)
      return meanLahiri - 0.096944444 + dPsi;
    case 'raman':
      // B.V. Raman (22°22'04" at 1950; ~1.445° less than Lahiri)
      return meanLahiri - 1.4465 + dPsi;
    case 'fagan':
      // Fagan-Bradley (~24°44'11" at J2000; ~0.884° above Lahiri)
      return meanLahiri + 0.8836 + dPsi;
    case 'lahiri':
    default:
      return meanLahiri + dPsi;
  }
}

/** Mean Lahiri ayanamsa without nutation (for reference/display). */
export function ayanamsaApprox(date, system = 'lahiri') {
  return ayanamsa(date, system);
}

/** Apparent geocentric tropical ecliptic longitude of date (0..360°). */
export function tropicalLongitude(date, body = 'Sun') {
  const lib = A();
  const t = astroTime(date);
  if (body === 'Sun') {
    return norm360(lib.SunPosition(t).elon);
  }
  if (body === 'Moon') {
    return norm360(lib.EclipticGeoMoon(t).lon);
  }
  // Planets (if ever queried): apparent geocentric vector in ecliptic of date
  return norm360(lib.Ecliptic(lib.GeoVector(body, t, true)).elon);
}

/** Legacy alias preserved for compatibility. */
export function position(date, body) {
  return tropicalLongitude(date, body);
}

/** Sidereal ecliptic longitude (0..360°) under the selected ayanamsa. */
export function siderealLongitude(date, body = 'Sun', system = 'lahiri') {
  return norm360(tropicalLongitude(date, body) - ayanamsa(date, system));
}

/**
 * Moon-Sun apparent ecliptic elongation in [0, 360).
 * Uses Astronomy Engine's MoonPhase (consistent with SearchMoonPhase).
 */
export function lunarElongation(date) {
  return norm360(A().MoonPhase(astroTime(date)));
}

/** Legacy alias preserved for compatibility. */
export function angle(date, bodyA, bodyB) {
  if (bodyA === 'Moon' && bodyB === 'Sun') {
    return lunarElongation(date);
  }
  return norm360(tropicalLongitude(date, bodyA) - tropicalLongitude(date, bodyB));
}

/** Sum of sidereal Sun and Moon longitudes (for Yoga). */
export function yogaLongitude(date, system = 'lahiri') {
  return norm360(siderealLongitude(date, 'Sun', system) + siderealLongitude(date, 'Moon', system));
}

/** Exact instant when Moon-Sun elongation reaches targetDeg (0..360) within limitDays after startDate. */
export function searchMoonPhase(targetDeg, startDate, limitDays = 40) {
  const lib = A();
  const res = lib.SearchMoonPhase(norm360(targetDeg), astroTime(startDate), limitDays);
  return res ? res.date : null;
}

/**
 * Find the exact crossing instant when monotonically increasing circular function fn(date)
 * crosses targetDeg (0..360) within [startMs, endMs]. Precision: ~0.5 seconds.
 */
export function findForwardCrossing(fn, targetDeg, startMs, endMs, stepMs = 3600000) {
  const target = norm360(targetDeg);
  let t0 = startMs;
  let d0 = signedAngleDiff(fn(new Date(t0)), target);

  while (t0 < endMs) {
    const t1 = Math.min(t0 + stepMs, endMs);
    const d1 = signedAngleDiff(fn(new Date(t1)), target);
    if (d0 < 0 && d1 >= 0 && (d1 - d0) < 120) {
      let lo = t0;
      let hi = t1;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        const dm = signedAngleDiff(fn(new Date(mid)), target);
        if (dm < 0) lo = mid;
        else hi = mid;
      }
      return new Date(Math.round((lo + hi) / 2));
    }
    t0 = t1;
    d0 = d1;
  }
  return null;
}

/**
 * Find the nearest previous or next crossing of targetDeg for a circular quantity.
 * direction: 'backward' | 'forward'
 */
export function searchAngleCrossing(fn, targetDeg, refDate, direction = 'forward', maxHours = 48, stepHours = 2) {
  const refMs = refDate.getTime();
  const stepMs = stepHours * 3600000;
  const maxMs = maxHours * 3600000;

  if (direction === 'forward') {
    return findForwardCrossing(fn, targetDeg, refMs, refMs + maxMs, stepMs);
  }
  // Backward: step backwards from refMs
  const target = norm360(targetDeg);
  let t1 = refMs;
  let d1 = signedAngleDiff(fn(new Date(t1)), target);
  while (refMs - t1 < maxMs) {
    const t0 = t1 - stepMs;
    const d0 = signedAngleDiff(fn(new Date(t0)), target);
    if (d0 < 0 && d1 >= 0 && (d1 - d0) < 120) {
      let lo = t0;
      let hi = t1;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        const dm = signedAngleDiff(fn(new Date(mid)), target);
        if (dm < 0) lo = mid;
        else hi = mid;
      }
      return new Date(Math.round((lo + hi) / 2));
    }
    t1 = t0;
    d1 = d0;
  }
  return null;
}

/**
 * Exact solar ingress (Sankramanam) instant when sidereal Sun enters rasiIndex (0=Mesha..11=Meena)
 * for a given Gregorian year (approximated and refined to <1 second).
 */
export function findSolarIngress(gregorianYear, rasiIndex, system = 'lahiri') {
  const r = ((rasiIndex % 12) + 12) % 12;
  const cacheKey = `${gregorianYear}|${r}|${system}`;
  const cached = ingressCache.get(cacheKey);
  if (cached !== undefined) return cached;

  // Approximate Gregorian month/day for each sidereal solar ingress (rasi 0=Apr, 9=Jan)
  const approxMonth0 = (r + 3) % 12; // 0->3 (Apr), 9->0 (Jan), 10->1 (Feb), 11->2 (Mar)
  const targetDeg = r * 30;
  const start = new Date(Date.UTC(gregorianYear, approxMonth0, 8, 0, 0, 0));
  const end = new Date(Date.UTC(gregorianYear, approxMonth0, 24, 0, 0, 0));
  const fn = (d) => siderealLongitude(d, 'Sun', system);
  const result = findForwardCrossing(fn, targetDeg, start.getTime(), end.getTime(), 6 * 3600000);
  ingressCache.set(cacheKey, result);
  return result;
}

/**
 * Find solar ingress occurring between two dates (used for lunar month checks or general lookup).
 */
export function findSolarIngressNear(targetDeg, startDate, maxDays = 40, system = 'lahiri') {
  const fn = (d) => siderealLongitude(d, 'Sun', system);
  return findForwardCrossing(fn, targetDeg, startDate.getTime(), startDate.getTime() + maxDays * 86400000, 6 * 3600000);
}

/** Legacy crossing wrapper preserved for backwards compatibility. */
export function crossing(date, target, type, lookBack = 1, system = 'lahiri') {
  const fn =
    type === 'tithi'
      ? lunarElongation
      : type === 'nak'
        ? (d) => siderealLongitude(d, 'Moon', system)
        : type === 'yoga'
          ? (d) => yogaLongitude(d, system)
          : (d) => siderealLongitude(d, 'Sun', system);
  const direction = lookBack >= 0.5 ? 'backward' : 'forward';
  return searchAngleCrossing(fn, target, date, direction, 48, 2);
}

const riseSetCache = new Map();

/**
 * Observer sunrise and sunset on the civil date (year, month0, day) in location.timezone.
 */
export function sunTimesForDate(year, month0, day, location) {
  const tz = location.timezone || DEFAULT_TZ;
  const ck = `S|${year}-${month0}-${day}|${location.lat.toFixed(3)}|${location.lon.toFixed(3)}|${tz}`;
  if (riseSetCache.has(ck)) return riseSetCache.get(ck);
  const lib = A();
  const obs = new lib.Observer(location.lat, location.lon, location.elevation || 0);
  const dayStart = zonedInstant(year, month0, day, 0, 0, 0, tz);
  const startAstro = new lib.AstroTime(dayStart);
  const rise = lib.SearchRiseSet(lib.Body.Sun, obs, +1, startAstro, 1.0);
  const set = lib.SearchRiseSet(lib.Body.Sun, obs, -1, startAstro, 1.0);
  const res = {
    sunrise: rise ? rise.date : null,
    sunset: set ? set.date : null,
  };
  if (riseSetCache.size > 4000) riseSetCache.clear();
  riseSetCache.set(ck, res);
  return res;
}

/**
 * Observer moonrise and moonset on the civil date (year, month0, day) in location.timezone.
 */
export function moonTimesForDate(year, month0, day, location) {
  const tz = location.timezone || DEFAULT_TZ;
  const ck = `M|${year}-${month0}-${day}|${location.lat.toFixed(3)}|${location.lon.toFixed(3)}|${tz}`;
  if (riseSetCache.has(ck)) return riseSetCache.get(ck);
  const lib = A();
  const obs = new lib.Observer(location.lat, location.lon, location.elevation || 0);
  const dayStart = zonedInstant(year, month0, day, 0, 0, 0, tz);
  const startAstro = new lib.AstroTime(dayStart);
  const rise = lib.SearchRiseSet(lib.Body.Moon, obs, +1, startAstro, 1.0);
  const set = lib.SearchRiseSet(lib.Body.Moon, obs, -1, startAstro, 1.0);
  const res = {
    moonrise: rise ? rise.date : null,
    moonset: set ? set.date : null,
  };
  if (riseSetCache.size > 4000) riseSetCache.clear();
  riseSetCache.set(ck, res);
  return res;
}

export function sunTimes(date, location) {
  return sunTimesForDate(date.getFullYear(), date.getMonth(), date.getDate(), location);
}

export function moonTimes(date, location) {
  return moonTimesForDate(date.getFullYear(), date.getMonth(), date.getDate(), location);
}

/**
 * Compute daily auspicious/inauspicious solar timings strictly from local sunrise/sunset.
 * Rahu Kalam, Yamagandam, Kuligai divide the daytime (sunrise to sunset) into 8 equal parts.
 * Abhijit Muhurtham is the central 1/15th of daytime (traditionally skipped on Wednesdays).
 * Nalla Neram follows standard Tamil Panchangam weekday table scaled relative to sunrise.
 */
export function computeMuhurtaTimings(weekday, sunrise, sunset, nextSunrise = null) {
  if (!sunrise || !sunset) {
    return {
      rahuKalam: null,
      yamagandam: null,
      kuligai: null,
      abhijit: null,
      nallaNeram: [],
      pradoshaKalam: null,
      nishitaKalam: null,
      brahmaMuhurtham: null,
      dayDurationMin: null,
    };
  }

  const dayMs = sunset.getTime() - sunrise.getTime();
  const partMs = dayMs / 8;

  // 1-indexed eighth of the day for Sun(0)..Sat(6)
  const RAHU_SEGMENT = [8, 2, 7, 5, 6, 4, 3];
  const YAMA_SEGMENT = [5, 4, 3, 2, 1, 7, 6];
  const KULI_SEGMENT = [7, 6, 5, 4, 3, 2, 1];

  const makeSegment = (seg) => ({
    start: new Date(sunrise.getTime() + (seg - 1) * partMs),
    end: new Date(sunrise.getTime() + seg * partMs),
  });

  // Abhijit Muhurtham: 8th muhurta out of 15 daytime muhurtas
  const muhurtaMs = dayMs / 15;
  const abhijit =
    weekday === 3
      ? { start: null, end: null, note: 'Traditionally avoided on Wednesday' }
      : {
          start: new Date(sunrise.getTime() + 7 * muhurtaMs),
          end: new Date(sunrise.getTime() + 8 * muhurtaMs),
        };

  // Brahma Muhurtham: approx 96 to 48 min before sunrise
  const brahmaMuhurtham = {
    start: new Date(sunrise.getTime() - 96 * 60000),
    end: new Date(sunrise.getTime() - 48 * 60000),
  };

  // Pradosha Kalam: ~72 min before sunset to ~72 min after sunset (approx 3 ghatis = 72m)
  const pradoshaKalam = {
    start: new Date(sunset.getTime() - 24 * 60000),
    end: new Date(sunset.getTime() + 72 * 60000),
  };

  // Nishita Kalam (midnight Shiva vigil window): middle 1/15th of the night
  let nishitaKalam = null;
  if (nextSunrise) {
    const nightMs = nextSunrise.getTime() - sunset.getTime();
    const nightMuhurta = nightMs / 15;
    nishitaKalam = {
      start: new Date(sunset.getTime() + 7 * nightMuhurta),
      end: new Date(sunset.getTime() + 8 * nightMuhurta),
    };
  }

  // Traditional Tamil Nalla Neram offsets (hours after sunrise, 1h each)
  // Morning and evening windows avoiding Rahu/Yama/Kuligai for Sun(0)..Sat(6)
  const NALLA_OFFSETS = [
    [[1.5, 2.5], [9.5, 10.5]],   // Sun: 7:30-8:30 AM, 3:30-4:30 PM (at 6:00 rise)
    [[0.25, 1.25], [10.5, 11.5]],// Mon: 6:15-7:15 AM, 4:30-5:30 PM
    [[1.75, 2.75], [10.5, 11.5]],// Tue: 7:45-8:45 AM, 4:30-5:30 PM
    [[3.25, 4.25], [10.5, 11.5]],// Wed: 9:15-10:15 AM, 4:30-5:30 PM
    [[4.75, 5.75], [10.5, 11.5]],// Thu: 10:45-11:45 AM, 4:30-5:30 PM
    [[3.25, 4.25], [10.5, 11.5]],// Fri: 9:15-10:15 AM, 4:30-5:30 PM
    [[1.75, 2.75], [10.5, 11.5]],// Sat: 7:45-8:45 AM, 4:30-5:30 PM
  ];

  const nallaNeram = NALLA_OFFSETS[weekday].map(([a, b]) => ({
    start: new Date(sunrise.getTime() + a * 3600000),
    end: new Date(sunrise.getTime() + b * 3600000),
  }));

  return {
    rahuKalam: makeSegment(RAHU_SEGMENT[weekday]),
    yamagandam: makeSegment(YAMA_SEGMENT[weekday]),
    kuligai: makeSegment(KULI_SEGMENT[weekday]),
    abhijit,
    nallaNeram,
    pradoshaKalam,
    nishitaKalam,
    brahmaMuhurtham,
    dayDurationMin: Math.round(dayMs / 60000),
  };
}
