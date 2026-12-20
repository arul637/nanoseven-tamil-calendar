/**
 * Astronomical Festival & Observance Calculation Engine.
 *
 * Computes EVERY observance and festival date dynamically from:
 *   - Exact solar ingresses (Makara, Mesha, Karka, etc.)
 *   - Exact lunar phase crossings (tithi start/end instants)
 *   - Exact sidereal Moon nakshatra crossings (start/end instants)
 *   - Observer-specific sunrise, sunset, moonrise, Pradosha Kalam,
 *     Arunodaya, Madhyahna, Aparahna, and Nishita Kalam
 *
 * Zero hardcoded annual festival dates.
 */

import {
  searchMoonPhase,
  findForwardCrossing,
  siderealLongitude,
  sunTimesForDate,
  moonTimesForDate,
} from './astronomy.js';
import { getTamilMonthSegmentsForYear, tamilDateForTuple } from './tamil-calendar.js';
import { NAK_SPAN } from './nakshatra.js';
import { FESTIVAL_META } from './festival-rules.js';
import {
  DEFAULT_TZ,
  dateKey,
  parseDateKey,
  addDaysToKey,
  zonedDateParts,
  formatTime,
} from './date-utils.js';
import { festivalYearCache } from './storage.js';

function overlapMs(aStart, aEnd, bStart, bEnd) {
  if (!aStart || !aEnd || !bStart || !bEnd) return 0;
  return Math.max(0, Math.min(aEnd.getTime(), bEnd.getTime()) - Math.max(aStart.getTime(), bStart.getTime()));
}

function inside(instant, start, end) {
  if (!instant || !start || !end) return false;
  return instant.getTime() >= start.getTime() && instant.getTime() <= end.getTime();
}

/** Find all exact [start, end] windows of a tithi (1..30) whose midpoint falls near [yearStart, yearEnd]. */
function findTithiWindows(tithiIndex1, startDate, endDate) {
  const startDeg = (tithiIndex1 - 1) * 12;
  const endDeg = (tithiIndex1 % 30) * 12;
  const windows = [];
  let cursor = new Date(startDate.getTime() - 2 * 86400000);
  const endMs = endDate.getTime() + 2 * 86400000;
  let guard = 0;

  while (cursor.getTime() <= endMs && guard < 18) {
    const tStart = searchMoonPhase(startDeg, cursor, 35);
    if (!tStart) break;
    const tEnd = searchMoonPhase(endDeg, new Date(tStart.getTime() + 6 * 3600000), 3);
    if (tEnd && tEnd.getTime() >= startDate.getTime() && tStart.getTime() <= endDate.getTime()) {
      windows.push({ start: tStart, end: tEnd });
    }
    if (tStart.getTime() > endMs) break;
    cursor = new Date(tStart.getTime() + 24 * 86400000);
    guard++;
  }
  return windows;
}

/** Find all exact [start, end] windows of a nakshatra (1..27) intersecting [startDate, endDate]. */
function findNakshatraWindows(nakIndex1, startDate, endDate, ayanamsa) {
  const startDeg = (nakIndex1 - 1) * NAK_SPAN;
  const endDeg = (nakIndex1 % 27) * NAK_SPAN;
  const fn = (d) => siderealLongitude(d, 'Moon', ayanamsa);
  const windows = [];
  let cursorMs = startDate.getTime() - 2 * 86400000;
  const endMs = endDate.getTime() + 2 * 86400000;
  let guard = 0;

  while (cursorMs <= endMs && guard < 18) {
    const nStart = findForwardCrossing(fn, startDeg, cursorMs, cursorMs + 34 * 86400000, 12 * 3600000);
    if (!nStart) break;
    const nEnd = findForwardCrossing(fn, endDeg, nStart.getTime() + 6 * 3600000, nStart.getTime() + 48 * 3600000, 6 * 3600000);
    if (nEnd && nEnd.getTime() >= startDate.getTime() && nStart.getTime() <= endDate.getTime()) {
      windows.push({ start: nStart, end: nEnd });
    }
    cursorMs = nStart.getTime() + 24 * 86400000;
    guard++;
  }
  return windows;
}

/** Candidate civil date keys spanned by [w.start, w.end] in location.timezone. */
function candidateKeys(w, tz) {
  const p1 = zonedDateParts(w.start, tz);
  const p2 = zonedDateParts(w.end, tz);
  const k1 = dateKey(p1.year, p1.month0, p1.day);
  const k2 = dateKey(p2.year, p2.month0, p2.day);
  const out = [];
  let cur = k1;
  let guard = 0;
  while (cur <= k2 && guard < 5) {
    out.push(cur);
    cur = addDaysToKey(cur, 1);
    guard++;
  }
  return out;
}

/** Choose the observed civil date key for a window [w.start, w.end] under a specific traditional rule. */
function pickDayKeyForWindow(w, location, mode = 'sunrise') {
  const tz = location.timezone || DEFAULT_TZ;
  const keys = candidateKeys(w, tz);
  if (!keys.length) return null;

  const evals = keys.map((k) => {
    const p = parseDateKey(k);
    const { sunrise, sunset } = sunTimesForDate(p.year, p.month0, p.day, location);
    const nextP = parseDateKey(addDaysToKey(k, 1));
    const { sunrise: nextSunrise } = sunTimesForDate(nextP.year, nextP.month0, nextP.day, location);
    const dayLen = sunrise && sunset ? sunset.getTime() - sunrise.getTime() : 12 * 3600000;
    const midday = sunrise ? new Date(sunrise.getTime() + dayLen * 0.5) : null;
    const aparahna = sunrise ? new Date(sunrise.getTime() + dayLen * 0.62) : null;
    const pradoshaStart = sunset ? new Date(sunset.getTime() - 24 * 60000) : null;
    const pradoshaEnd = sunset ? new Date(sunset.getTime() + 72 * 60000) : null;
    const arunodayaStart = sunrise ? new Date(sunrise.getTime() - 96 * 60000) : null;
    const nightLen = sunset && nextSunrise ? nextSunrise.getTime() - sunset.getTime() : 12 * 3600000;
    const nishitaStart = sunset ? new Date(sunset.getTime() + (nightLen * 7) / 15) : null;
    const nishitaEnd = sunset ? new Date(sunset.getTime() + (nightLen * 8) / 15) : null;
    return {
      key: k,
      sunrise,
      sunset,
      midday,
      aparahna,
      pradoshaStart,
      pradoshaEnd,
      arunodayaStart,
      nishitaStart,
      nishitaEnd,
      dayOverlap: overlapMs(w.start, w.end, sunrise, sunset),
    };
  });

  if (mode === 'sunrise') {
    const hit = evals.find((e) => inside(e.sunrise, w.start, w.end));
    if (hit) return hit.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'ekadashi-smarta') {
    const hits = evals.filter((e) => inside(e.sunrise, w.start, w.end));
    if (hits.length) return hits[0].key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'ekadashi-vaishnava') {
    // Vaishnava (Suddha Ekadashi): must be free of Dashami at Arunodaya (sunrise - 96 min).
    const pure = evals.filter((e) => inside(e.arunodayaStart, w.start, w.end) && inside(e.sunrise, w.start, w.end));
    if (pure.length) return pure[0].key;
    const sunriseHits = evals.filter((e) => inside(e.sunrise, w.start, w.end));
    if (sunriseHits.length > 1) return sunriseHits[1].key;
    if (sunriseHits.length === 1) {
      // If Dashami touches Arunodaya on sunriseHits[0], check next day if it has some Ekadashi
      const next = evals[evals.indexOf(sunriseHits[0]) + 1];
      if (next && w.end.getTime() > (sunriseHits[0].sunrise?.getTime() || 0) + 20 * 3600000) {
        return next.key;
      }
      return sunriseHits[0].key;
    }
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'madhyahna') {
    const hit = evals.find((e) => inside(e.midday, w.start, w.end));
    if (hit) return hit.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'aparahna') {
    // Prefer day with Amavasai during afternoon (or sunrise if afternoon misses)
    const hit = evals.find((e) => inside(e.aparahna, w.start, w.end));
    if (hit) return hit.key;
    const srHit = evals.find((e) => inside(e.sunrise, w.start, w.end));
    if (srHit) return srHit.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'evening') {
    // Pournami: prefer day when full moon covers sunset/evening twilight
    const scored = evals.map((e) => ({
      e,
      score:
        (inside(e.sunset, w.start, w.end) ? 10 : 0) +
        overlapMs(w.start, w.end, e.pradoshaStart, e.pradoshaEnd) / 60000 +
        (inside(e.sunrise, w.start, w.end) ? 1 : 0),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].e.key;
  }

  if (mode === 'pradosha') {
    // Trayodashi prevailing during Pradosha Kalam (sunset - 24m to sunset + 72m)
    const scored = evals.map((e) => ({
      e,
      ov: overlapMs(w.start, w.end, e.pradoshaStart, e.pradoshaEnd),
      sunsetIn: inside(e.sunset, w.start, w.end) ? 1 : 0,
    }));
    scored.sort((a, b) => b.sunsetIn - a.sunsetIn || b.ov - a.ov);
    if (scored[0].ov > 0 || scored[0].sunsetIn > 0) return scored[0].e.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'moonrise') {
    // Sankatahara Chaturthi: Krishna Chaturthi prevailing at moonrise
    let best = null;
    for (const e of evals) {
      const p = parseDateKey(e.key);
      const { moonrise } = moonTimesForDate(p.year, p.month0, p.day, location);
      if (moonrise && inside(moonrise, w.start, w.end)) {
        best = e.key;
        break;
      }
    }
    if (best) return best;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'arunodaya') {
    // Tamil Deepavali (Naraka Chaturdashi): Chaturdashi during Arunodaya (sunrise - 96m .. sunrise)
    const scored = evals.map((e) => ({
      e,
      ov: overlapMs(w.start, w.end, e.arunodayaStart, e.sunrise),
      srIn: inside(e.sunrise, w.start, w.end) ? 1 : 0,
    }));
    scored.sort((a, b) => b.ov - a.ov || b.srIn - a.srIn);
    if (scored[0].ov > 0) return scored[0].e.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'nishita') {
    // Shivaratri: Krishna Chaturdashi during Nishita Kalam (midnight)
    const scored = evals.map((e) => ({
      e,
      ov: overlapMs(w.start, w.end, e.nishitaStart, e.nishitaEnd),
    }));
    scored.sort((a, b) => b.ov - a.ov);
    if (scored[0].ov > 0) return scored[0].e.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  if (mode === 'sunrise-or-day') {
    // Monthly Krithigai: prefer sunrise coverage, otherwise maximum daytime overlap
    const srHit = evals.find((e) => inside(e.sunrise, w.start, w.end));
    const maxDay = [...evals].sort((a, b) => b.dayOverlap - a.dayOverlap)[0];
    if (srHit && srHit.dayOverlap >= 2 * 3600000) return srHit.key;
    return maxDay.key;
  }

  if (mode === 'sunset') {
    // Karthigai Deepam: Krittika prevailing at sunset / evening
    const scored = evals.map((e) => ({
      e,
      sunsetIn: inside(e.sunset, w.start, w.end) ? 1 : 0,
      ov: overlapMs(w.start, w.end, e.pradoshaStart, e.pradoshaEnd),
    }));
    scored.sort((a, b) => b.sunsetIn - a.sunsetIn || b.ov - a.ov);
    if (scored[0].sunsetIn || scored[0].ov > 0) return scored[0].e.key;
    return evals.sort((a, b) => b.dayOverlap - a.dayOverlap)[0].key;
  }

  return evals[0].key;
}

function makeEvent(id, dateKeyStr, overrides = {}, windowInfo = null, tz = DEFAULT_TZ) {
  const base = FESTIVAL_META[id];
  if (!base) return null;
  const p = parseDateKey(dateKeyStr);
  return {
    ...base,
    ...overrides,
    id: overrides.id || base.id,
    dateKey: dateKeyStr,
    year: p.year,
    month0: p.month0,
    day: p.day,
    windowStart: windowInfo ? windowInfo.start : null,
    windowEnd: windowInfo ? windowInfo.end : null,
    windowLabel: windowInfo
      ? `${formatTime(windowInfo.start, tz)} – ${formatTime(windowInfo.end, tz)}`
      : null,
  };
}

function pushEvent(map, evt) {
  if (!evt || !evt.dateKey) return;
  if (!map[evt.dateKey]) map[evt.dateKey] = [];
  // Avoid duplicating identical id on same date
  if (!map[evt.dateKey].some((e) => e.id === evt.id && e.name === evt.name)) {
    map[evt.dateKey].push(evt);
  }
}

function tamilMonthOfKey(k, location, ayanamsa, rule) {
  const p = parseDateKey(k);
  return tamilDateForTuple(p.year, p.month0, p.day, location, ayanamsa, rule);
}

/**
 * Compute and cache all astronomically derived festivals & observances for a Gregorian year.
 * Returns { byDate: Record<'YYYY-MM-DD', Event[]>, all: Event[] }.
 */
export function getYearFestivals(year, location, options = {}) {
  const ayanamsa = options.ayanamsa || 'lahiri';
  const sankramanaRule = options.sankramanaRule || 'sunset';
  const ekadashiTradition = options.ekadashiTradition || 'smarta';
  const tz = location.timezone || DEFAULT_TZ;
  const cacheKey = `${year}|${location.lat.toFixed(4)}|${location.lon.toFixed(4)}|${tz}|${ayanamsa}|${sankramanaRule}|${ekadashiTradition}`;

  const cached = festivalYearCache.get(cacheKey);
  if (cached) return cached;

  const byDate = {};
  const yearStart = new Date(Date.UTC(year - 1, 11, 20, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 10, 0, 0, 0));
  const targetPrefix = `${year}-`;

  const addIfInYear = (evt) => {
    if (evt && evt.dateKey.startsWith(targetPrefix)) pushEvent(byDate, evt);
  };

  // ---------------------------------------------------------------------------
  // 1. Solar Tamil calendar festivals (exact Sankramanam + configured rule)
  // ---------------------------------------------------------------------------
  const segments = getTamilMonthSegmentsForYear(year, location, ayanamsa, sankramanaRule);
  for (const seg of segments) {
    if (seg.startKey.startsWith(targetPrefix)) {
      addIfInYear(
        makeEvent(
          'maasa-pirappu',
          seg.startKey,
          {
            name: `${seg.monthEnglish} Pirappu`,
            ta: `${seg.month} பிறப்பு`,
            subtitle: `Day 1 of ${seg.monthEnglish}`,
          },
          null,
          tz
        )
      );
    }

    // Chithirai 1 → Tamil Puthandu (New Year)
    if (seg.tamilMonthIndex === 0) {
      addIfInYear(makeEvent('puthandu', seg.startKey, {}, null, tz));
    }

    // Thai 1 → Thai Pongal (+ Bhogi, Mattu Pongal, Kaanum Pongal)
    if (seg.tamilMonthIndex === 9) {
      addIfInYear(makeEvent('bhogi', addDaysToKey(seg.startKey, -1), {}, null, tz));
      addIfInYear(makeEvent('thai-pongal', seg.startKey, {}, null, tz));
      addIfInYear(makeEvent('mattu-pongal', addDaysToKey(seg.startKey, 1), {}, null, tz));
      addIfInYear(makeEvent('kaanum-pongal', addDaysToKey(seg.startKey, 2), {}, null, tz));
    }

    // Aadi 18 → Aadi Perukku (Pathinettam Perukku)
    if (seg.tamilMonthIndex === 3) {
      addIfInYear(makeEvent('aadi-perukku', addDaysToKey(seg.startKey, 17), {}, null, tz));
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Amavasai (30) — including Thai, Aadi, Mahalaya, and Hanuman Jayanthi
  // ---------------------------------------------------------------------------
  const amavasaiWindows = findTithiWindows(30, yearStart, yearEnd);
  const amavasaiKeys = [];
  for (const w of amavasaiWindows) {
    const k = pickDayKeyForWindow(w, location, 'aparahna');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    amavasaiKeys.push({ key: k, window: w, tamil: td });
    addIfInYear(makeEvent('amavasai', k, {}, w, tz));

    if (td.monthIndex === 3) {
      addIfInYear(makeEvent('aadi-amavasai', k, {}, w, tz));
    } else if (td.monthIndex === 9) {
      addIfInYear(makeEvent('thai-amavasai', k, {}, w, tz));
    } else if (td.monthIndex === 5) {
      addIfInYear(makeEvent('mahalaya-amavasai', k, {}, w, tz));
    } else if (td.monthIndex === 8) {
      // Tamil Hanuman Jayanthi: Margazhi Amavasai (Moola star alignment)
      addIfInYear(makeEvent('hanuman-jayanthi', k, {}, w, tz));
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Pournami (15) — including Chitra Pournami & Avani Avittam
  // ---------------------------------------------------------------------------
  const pournamiWindows = findTithiWindows(15, yearStart, yearEnd);
  for (const w of pournamiWindows) {
    const k = pickDayKeyForWindow(w, location, 'evening');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    addIfInYear(makeEvent('pournami', k, {}, w, tz));
    if (td.monthIndex === 0) {
      addIfInYear(makeEvent('chitra-pournami', k, {}, w, tz));
    } else if (td.monthIndex === 4) {
      addIfInYear(makeEvent('avani-avittam', k, {}, w, tz));
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Ekadashi (11 & 26) — Smarta / Vaishnava + Vaikuntha Ekadashi (Margazhi)
  // ---------------------------------------------------------------------------
  const ekMode = ekadashiTradition === 'vaishnava' ? 'ekadashi-vaishnava' : 'ekadashi-smarta';
  for (const tIdx of [11, 26]) {
    const wins = findTithiWindows(tIdx, yearStart, yearEnd);
    for (const w of wins) {
      const k = pickDayKeyForWindow(w, location, ekMode);
      if (!k) continue;
      const isShukla = tIdx === 11;
      const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
      addIfInYear(
        makeEvent(
          'ekadashi',
          k,
          {
            name: isShukla ? 'Shukla Ekadashi' : 'Krishna Ekadashi',
            ta: isShukla ? 'சுக்ல ஏகாதசி' : 'கிருஷ்ண ஏகாதசி',
          },
          w,
          tz
        )
      );
      if (isShukla && td.monthIndex === 8) {
        // Margazhi Shukla Ekadashi → Vaikuntha Ekadashi
        addIfInYear(makeEvent('vaikuntha-ekadashi', k, {}, w, tz));
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Pradosham (13 & 28) — Pradosha Kalam (evening sunset window)
  // ---------------------------------------------------------------------------
  for (const tIdx of [13, 28]) {
    const wins = findTithiWindows(tIdx, yearStart, yearEnd);
    for (const w of wins) {
      const k = pickDayKeyForWindow(w, location, 'pradosha');
      if (!k) continue;
      const p = parseDateKey(k);
      const dow = new Date(Date.UTC(p.year, p.month0, p.day)).getUTCDay();
      const prefix = dow === 6 ? 'Shani ' : dow === 1 ? 'Soma ' : '';
      const prefixTa = dow === 6 ? 'சனி ' : dow === 1 ? 'சோம ' : '';
      addIfInYear(
        makeEvent(
          'pradosham',
          k,
          {
            name: `${prefix}Pradosham`,
            ta: `${prefixTa}பிரதோஷம்`,
            tone: dow === 6 ? 'orange' : 'indigo',
            importance: dow === 6 || dow === 1 ? 'Major' : 'Monthly',
          },
          w,
          tz
        )
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Sashti (6) & Soorasamharam (Skanda Sashti after primary Aippasi Amavasai)
  // ---------------------------------------------------------------------------
  // When Aippasi contains two Amavasais (e.g. 2028), use the FIRST (Ashwin/Tula) one.
  const firstAippasiAmavasai = amavasaiKeys.find((a) => a.tamil.monthIndex === 6 && a.key.startsWith(targetPrefix))
    || amavasaiKeys.find((a) => a.tamil.monthIndex === 6 || (a.tamil.monthIndex === 7 && a.tamil.day <= 2));
  const sashtiWindows = findTithiWindows(6, yearStart, yearEnd);
  let soorasamharamAdded = false;
  for (const w of sashtiWindows) {
    const k = pickDayKeyForWindow(w, location, 'madhyahna');
    if (!k) continue;
    addIfInYear(makeEvent('sashti', k, {}, w, tz));
    if (
      !soorasamharamAdded &&
      firstAippasiAmavasai &&
      k.startsWith(targetPrefix) &&
      w.start.getTime() > firstAippasiAmavasai.window.end.getTime() &&
      w.start.getTime() - firstAippasiAmavasai.window.end.getTime() < 9 * 86400000
    ) {
      addIfInYear(makeEvent('soorasamharam', k, {}, w, tz));
      soorasamharamAdded = true;
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Sankatahara Chaturthi (19 — moonrise) & Vinayagar Chaturthi (4 — midday)
  // ---------------------------------------------------------------------------
  const sankataWindows = findTithiWindows(19, yearStart, yearEnd);
  for (const w of sankataWindows) {
    const k = pickDayKeyForWindow(w, location, 'moonrise');
    if (!k) continue;
    addIfInYear(makeEvent('sankatahara-chaturthi', k, {}, w, tz));
  }

  const shuklaChaturthiWindows = findTithiWindows(4, yearStart, yearEnd);
  for (const w of shuklaChaturthiWindows) {
    const k = pickDayKeyForWindow(w, location, 'madhyahna');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    // Vinayagar Chaturthi: Avani (4) or early Purattasi (5) if following Avani Amavasai
    if (td.monthIndex === 4 || (td.monthIndex === 5 && td.day <= 6)) {
      const prevAmavasai = amavasaiKeys.filter((a) => a.window.end.getTime() < w.start.getTime()).pop();
      if (prevAmavasai && prevAmavasai.tamil.monthIndex === 4) {
        addIfInYear(makeEvent('vinayagar-chaturthi', k, {}, w, tz));
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Masa Shivaratri (29 — Nishita), Maha Shivaratri (Maasi), Deepavali (Aippasi)
  // ---------------------------------------------------------------------------
  const chaturdashiWindows = findTithiWindows(29, yearStart, yearEnd);
  let deepavaliAdded = false;
  let mahaShivaratriAdded = false;
  for (const w of chaturdashiWindows) {
    const kNishita = pickDayKeyForWindow(w, location, 'nishita');
    if (kNishita) {
      const td = tamilMonthOfKey(kNishita, location, ayanamsa, sankramanaRule);
      addIfInYear(makeEvent('masa-shivaratri', kNishita, {}, w, tz));
      // Maha Shivaratri: Maasi month (monthIndex 10), or last day of Thai if Magha Phalguna falls there
      if (!mahaShivaratriAdded && kNishita.startsWith(targetPrefix) && (td.monthIndex === 10 || (td.monthIndex === 9 && td.day >= 28))) {
        addIfInYear(makeEvent('maha-shivaratri', kNishita, {}, w, tz));
        mahaShivaratriAdded = true;
      }
    }
    // Tamil Deepavali: Naraka Chaturdashi prevailing at Arunodaya (pre-sunrise) in Aippasi
    // If Aippasi has two Krishna Chaturdashis (e.g. 2028), use the FIRST (Ashwin) occurrence.
    const kAruno = pickDayKeyForWindow(w, location, 'arunodaya');
    if (kAruno && !deepavaliAdded && kAruno.startsWith(targetPrefix)) {
      const td = tamilMonthOfKey(kAruno, location, ayanamsa, sankramanaRule);
      if (td.monthIndex === 6) {
        addIfInYear(makeEvent('deepavali', kAruno, {}, w, tz));
        deepavaliAdded = true;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 9. Krishna Jayanthi (23 — Avani), Rama Navami (9 — Chaitra), Akshaya Tritiya (3)
  // ---------------------------------------------------------------------------
  for (const w of findTithiWindows(23, yearStart, yearEnd)) {
    const k = pickDayKeyForWindow(w, location, 'nishita');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 4) {
      addIfInYear(makeEvent('krishna-jayanthi', k, {}, w, tz));
    }
  }

  for (const w of findTithiWindows(9, yearStart, yearEnd)) {
    const k = pickDayKeyForWindow(w, location, 'madhyahna');
    if (!k) continue;
    const prevAmavasai = amavasaiKeys.filter((a) => a.window.end.getTime() < w.start.getTime()).pop();
    if (prevAmavasai && prevAmavasai.tamil.monthIndex === 11) {
      addIfInYear(makeEvent('rama-navami', k, {}, w, tz));
    }
  }

  for (const w of findTithiWindows(3, yearStart, yearEnd)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise');
    if (!k) continue;
    const prevAmavasai = amavasaiKeys.filter((a) => a.window.end.getTime() < w.start.getTime()).pop();
    if (prevAmavasai && prevAmavasai.tamil.monthIndex === 0) {
      addIfInYear(makeEvent('akshaya-tritiya', k, {}, w, tz));
    }
  }

  // ---------------------------------------------------------------------------
  // 10. Navaratri, Saraswathi Poojai (Ayudha Poojai), Vijayadashami
  //     Anchored to Mahalaya Amavasai (Purattasi Amavasai).
  // ---------------------------------------------------------------------------
  const mahalayaList = amavasaiKeys.filter((a) => a.tamil.monthIndex === 5);
  for (const mah of mahalayaList) {
    const startAfter = new Date(mah.window.end.getTime() - 12 * 3600000);
    const endAfter = new Date(mah.window.end.getTime() + 14 * 86400000);

    const pratipada = findTithiWindows(1, startAfter, endAfter)[0];
    if (pratipada) {
      const k = pickDayKeyForWindow(pratipada, location, 'sunrise');
      if (k) addIfInYear(makeEvent('navaratri-start', k, {}, pratipada, tz));
    }
    const navami = findTithiWindows(9, startAfter, endAfter)[0];
    if (navami) {
      const k = pickDayKeyForWindow(navami, location, 'madhyahna');
      if (k) addIfInYear(makeEvent('saraswathi-poojai', k, {}, navami, tz));
    }
    const dashami = findTithiWindows(10, startAfter, endAfter)[0];
    if (dashami) {
      const k = pickDayKeyForWindow(dashami, location, 'madhyahna');
      if (k) addIfInYear(makeEvent('vijayadashami', k, {}, dashami, tz));
    }
  }

  // ---------------------------------------------------------------------------
  // 11. Nakshatra Observances: Krithigai, Karthigai Deepam, Arudra, Poosam,
  //     Masi Magam, Panguni Uthiram, Vaikasi Visakam
  // ---------------------------------------------------------------------------
  // Krittika (3)
  for (const w of findNakshatraWindows(3, yearStart, yearEnd, ayanamsa)) {
    const kDay = pickDayKeyForWindow(w, location, 'sunrise-or-day');
    if (kDay) {
      const td = tamilMonthOfKey(kDay, location, ayanamsa, sankramanaRule);
      addIfInYear(makeEvent('krithigai', kDay, {}, w, tz));
      if (td.monthIndex === 3) {
        addIfInYear(makeEvent('aadi-krithigai', kDay, {}, w, tz));
      } else if (td.monthIndex === 9) {
        addIfInYear(makeEvent('thai-krithigai', kDay, {}, w, tz));
      }
    }
    // Karthigai Deepam: Krittika at sunset/Pradosha in Karthigai month (7)
    const kEve = pickDayKeyForWindow(w, location, 'sunset');
    if (kEve) {
      const tdEve = tamilMonthOfKey(kEve, location, ayanamsa, sankramanaRule);
      if (tdEve.monthIndex === 7) {
        addIfInYear(makeEvent('karthigai-deepam', kEve, {}, w, tz));
      }
    }
  }

  // Arudra Darshan: Ardra / Thiruvathirai (6) in Margazhi (8) at sunrise
  for (const w of findNakshatraWindows(6, yearStart, yearEnd, ayanamsa)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 8) {
      addIfInYear(makeEvent('arudra-darshan', k, {}, w, tz));
    }
  }

  // Thai Poosam: Pushya / Poosam (8) in Thai (9)
  for (const w of findNakshatraWindows(8, yearStart, yearEnd, ayanamsa)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise-or-day');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 9) {
      addIfInYear(makeEvent('thai-poosam', k, {}, w, tz));
    }
  }

  // Masi Magam: Magha (10) in Maasi (10)
  for (const w of findNakshatraWindows(10, yearStart, yearEnd, ayanamsa)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise-or-day');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 10) {
      addIfInYear(makeEvent('masi-magam', k, {}, w, tz));
    }
  }

  // Panguni Uthiram: Uttara Phalguni (12) in Panguni (11)
  for (const w of findNakshatraWindows(12, yearStart, yearEnd, ayanamsa)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise-or-day');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 11) {
      addIfInYear(makeEvent('panguni-uthiram', k, {}, w, tz));
    }
  }

  // Vaikasi Visakam: Vishakha (16) in Vaikasi (1)
  for (const w of findNakshatraWindows(16, yearStart, yearEnd, ayanamsa)) {
    const k = pickDayKeyForWindow(w, location, 'sunrise-or-day');
    if (!k) continue;
    const td = tamilMonthOfKey(k, location, ayanamsa, sankramanaRule);
    if (td.monthIndex === 1) {
      addIfInYear(makeEvent('vaikasi-visakam', k, {}, w, tz));
    }
  }

  // Sort events inside each day by importance (Major first)
  const rank = { Major: 0, Monthly: 1, Minor: 2 };
  const all = [];
  for (const k of Object.keys(byDate).sort()) {
    byDate[k].sort((a, b) => (rank[a.importance] ?? 9) - (rank[b.importance] ?? 9) || a.name.localeCompare(b.name));
    all.push(...byDate[k]);
  }

  const result = { byDate, all, year };
  festivalYearCache.set(cacheKey, result);
  return result;
}

export function getEventsForDateKey(dateKeyStr, location, options = {}) {
  const p = parseDateKey(dateKeyStr);
  if (!p) return [];
  const { byDate } = getYearFestivals(p.year, location, options);
  return byDate[dateKeyStr] || [];
}

export function eventsForMonth(year, month0, location, options = {}) {
  const { all } = getYearFestivals(year, location, options);
  return all.filter((e) => e.month0 === month0);
}

/** Return the next `count` upcoming events from `fromKey` (scans current + next year). */
export function getUpcomingFestivals(fromKey, location, options = {}, count = 8, majorOnly = true) {
  const p = parseDateKey(fromKey);
  if (!p) return [];
  const y1 = getYearFestivals(p.year, location, options).all;
  const y2 = getYearFestivals(p.year + 1, location, options).all;
  const combined = [...y1, ...y2].filter((e) => e.dateKey >= fromKey);
  const filtered = majorOnly ? combined.filter((e) => e.importance === 'Major') : combined.filter((e) => e.importance !== 'Minor');
  return filtered.slice(0, count);
}
