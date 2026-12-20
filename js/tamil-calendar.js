/**
 * Exact Solar Tamil Calendar engine (Thirukanitham / Drik Siddhanta).
 * Computes solar ingress (Sankramanam) instants, maps Gregorian dates to
 * exact Tamil month & day (1..32) based on observer location & rule,
 * and derives the 60-year Tamil Samvatsara cycle (Prabhava..Akshaya).
 */

import {
  findSolarIngress,
  sunTimesForDate,
  siderealLongitude,
} from './astronomy.js';
import {
  DEFAULT_TZ,
  zonedDateParts,
  zonedInstant,
  dateKey,
  daysBetweenKeys,
  parseDateKey,
} from './date-utils.js';

export const tamilMonths = [
  'சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி',
  'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி',
];

export const tamilMonthEnglish = [
  'Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Avani', 'Purattasi',
  'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni',
];

export const tamilMonthShort = [
  'Chit', 'Vaik', 'Aani', 'Aadi', 'Avan', 'Pura',
  'Aipp', 'Kart', 'Marg', 'Thai', 'Maas', 'Pang',
];

export const tamilWeekdays = [
  'ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை',
  'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை',
];

export const tamilWeekdaysShort = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

/** 60-year Tamil Samvatsara cycle (Prabhava = 1987-88, Plavanga = 2027-28, Kilaka = 2028-29). */
export const tamilYearsEn = [
  'Prabhava', 'Vibhava', 'Shukla', 'Pramodoota', 'Prajothpatti', 'Angirasa',
  'Srimukha', 'Bhava', 'Yuva', 'Dhatu', 'Ishvara', 'Bahudhanya',
  'Pramathi', 'Vikrama', 'Vrisha', 'Chitrabhanu', 'Svabhanu', 'Tarana',
  'Parthiva', 'Vyaya', 'Sarvajit', 'Sarvadhari', 'Virodhi', 'Vikrita',
  'Khara', 'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukhi',
  'Hevilambi', 'Vilambi', 'Vikari', 'Sharvari', 'Plava', 'Shubhakrit',
  'Shobhakrit', 'Krodhi', 'Vishvavasu', 'Parabhava', 'Plavanga', 'Kilaka',
  'Saumya', 'Sadharana', 'Virodhikrit', 'Paridhavi', 'Pramadicha', 'Ananda',
  'Rakshasa', 'Nala', 'Pingala', 'Kalayukti', 'Siddharthi', 'Raudri',
  'Durmati', 'Dundubhi', 'Rudhirodgari', 'Raktakshi', 'Krodhana', 'Akshaya',
];

export const tamilYearsTa = [
  'பிரபவ', 'விபவ', 'சுக்ல', 'பிரமோதூத', 'பிரஜோற்பத்தி', 'ஆங்கீரச',
  'ஸ்ரீமுக', 'பவ', 'யுவ', 'தாது', 'ஈஸ்வர', 'வெகுதான்ய',
  'பிரமாதி', 'விக்கிரம', 'விஷு', 'சித்திரபானு', 'சுபானு', 'தாரண',
  'பார்த்திப', 'விய', 'சர்வஜித்', 'சர்வதாரி', 'விரோதி', 'விக்ருதி',
  'கர', 'நந்தன', 'விஜய', 'ஜய', 'மன்மத', 'துன்முகி',
  'ஹேவிளம்பி', 'விளம்பி', 'விகாரி', 'சார்வரி', 'பிலவ', 'சுபகிருது',
  'சோபகிருது', 'குரோதி', 'விஸ்வாவசு', 'பராபவ', 'பிலவங்க', 'கீலக',
  'சௌமிய', 'சாதாரண', 'விரோதிகிருது', 'பரிதாபி', 'பிரமாதீச', 'ஆனந்த',
  'ராட்சச', 'நள', 'பிங்கள', 'காளயுக்தி', 'சித்தார்த்தி', 'ரௌத்ரி',
  'துர்மதி', 'துந்துபி', 'ருத்ரோத்காரி', 'ரக்தாட்சி', 'குரோதன', 'அக்ஷய',
];

/**
 * Determine the civil date key ('YYYY-MM-DD') on which a Tamil month begins (Day 1),
 * given the exact solar ingress instant and observer location/rule.
 *
 * Rules:
 * - 'sunset' (Tamil traditional Thirukanitham / Vakya standard):
 *     If Sankramanam occurs before local sunset on civil day D, Day 1 = D.
 *     If after local sunset, Day 1 = D + 1.
 * - 'sunrise':
 *     If Sankramanam occurs before local sunrise on civil day D, Day 1 = D; else D + 1.
 * - 'midnight':
 *     Day 1 = civil day D containing the ingress instant.
 */
export function resolveIngressCivilKey(ingressDate, location, rule = 'sunset') {
  const tz = location.timezone || DEFAULT_TZ;
  const p = zonedDateParts(ingressDate, tz);
  const baseKey = dateKey(p.year, p.month0, p.day);

  if (rule === 'midnight') return baseKey;

  const { sunrise, sunset } = sunTimesForDate(p.year, p.month0, p.day, location);
  if (rule === 'sunrise') {
    if (sunrise && ingressDate.getTime() < sunrise.getTime()) return baseKey;
    return dateKey(p.year, p.month0, p.day + 1);
  }
  // Default: 'sunset' rule (standard in Tamil Nadu panchangams)
  if (sunset && ingressDate.getTime() <= sunset.getTime()) return baseKey;
  return dateKey(p.year, p.month0, p.day + 1);
}

/**
 * Return the start info for a given Tamil month (0=Chithirai..11=Panguni) whose
 * solar ingress falls in the specified Gregorian year.
 */
export function getTamilMonthStart(gregorianYear, tamilMonthIndex, location, ayanamsa = 'lahiri', rule = 'sunset') {
  const m = ((tamilMonthIndex % 12) + 12) % 12;
  const rasiIndex = m; // 0=Mesha (Chithirai) .. 9=Makara (Thai) .. 11=Meena (Panguni)
  const ingress = findSolarIngress(gregorianYear, rasiIndex, ayanamsa);
  if (!ingress) return null;
  const startKey = resolveIngressCivilKey(ingress, location, rule);
  return {
    tamilMonthIndex: m,
    rasiIndex,
    ingress,
    startKey,
    gregorianYear,
  };
}

const segmentsCache = new Map();

export function clearTamilCalendarCache() {
  segmentsCache.clear();
}

/**
 * Precompute all 12 Tamil month starts spanning a Gregorian year (plus Dec/Jan boundaries).
 * Returns sorted array of month segments { tamilMonthIndex, month, monthEnglish, monthShort,
 * startKey, endKey, lengthDays, ingress, tamilYearIndex, tamilYearEn, tamilYearTa, shakaYear }.
 */
export function getTamilMonthSegmentsForYear(gregorianYear, location, ayanamsa = 'lahiri', rule = 'sunset') {
  const tz = location.timezone || DEFAULT_TZ;
  const ck = `${gregorianYear}|${location.lat.toFixed(3)}|${location.lon.toFixed(3)}|${tz}|${ayanamsa}|${rule}`;
  if (segmentsCache.has(ck)) return segmentsCache.get(ck);

  // Collect ingresses from previous year's Margazhi through next year's Thai
  const raw = [];
  for (const yr of [gregorianYear - 1, gregorianYear, gregorianYear + 1]) {
    for (let m = 0; m < 12; m++) {
      const approxGregMonth0 = (m + 3) % 12;
      // Only compute boundaries near our target year
      if (yr === gregorianYear - 1 && approxGregMonth0 < 10) continue;
      if (yr === gregorianYear + 1 && approxGregMonth0 > 1) continue;
      const start = getTamilMonthStart(yr, m, location, ayanamsa, rule);
      if (start) raw.push(start);
    }
  }
  raw.sort((a, b) => a.startKey.localeCompare(b.startKey));

  const segments = [];
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    const next = raw[i + 1];
    const lengthDays = next ? daysBetweenKeys(cur.startKey, next.startKey) : 30;
    const sp = parseDateKey(cur.startKey);
    // Tamil solar year switches at Chithirai 1 (monthIndex 0)
    const chithiraiBaseYear = cur.tamilMonthIndex <= 8 ? sp.year : sp.year - 1;
    // Wait: months Thai(9), Maasi(10), Panguni(11) occur in Jan–Mar of the year following Chithirai
    const solarYear = cur.tamilMonthIndex >= 9 ? sp.year - 1 : sp.year;
    const yearCycleIdx = ((solarYear - 1987) % 60 + 60) % 60;
    const shakaYear = solarYear - 78;
    const tiruvalluvarYear = solarYear + 31;

    segments.push({
      ...cur,
      endKey: next ? dateKey(parseDateKey(next.startKey).year, parseDateKey(next.startKey).month0, parseDateKey(next.startKey).day - 1) : null,
      lengthDays,
      month: tamilMonths[cur.tamilMonthIndex],
      monthEnglish: tamilMonthEnglish[cur.tamilMonthIndex],
      monthShort: tamilMonthShort[cur.tamilMonthIndex],
      tamilYearIndex: yearCycleIdx,
      tamilYearEn: tamilYearsEn[yearCycleIdx],
      tamilYearTa: tamilYearsTa[yearCycleIdx],
      shakaYear,
      tiruvalluvarYear,
      solarYear,
      _chithiraiBaseYear: chithiraiBaseYear,
    });
  }
  if (segmentsCache.size > 200) segmentsCache.clear();
  segmentsCache.set(ck, segments);
  return segments;
}

/**
 * Exact Tamil calendar date for civil tuple (year, month0, day) at location.
 */
export function tamilDateForTuple(year, month0, day, location, ayanamsa = 'lahiri', rule = 'sunset') {
  const key = dateKey(year, month0, day);
  const segments = getTamilMonthSegmentsForYear(year, location, ayanamsa, rule);
  let active = segments[0];
  for (const seg of segments) {
    if (seg.startKey <= key) active = seg;
    else break;
  }
  const dayNum = daysBetweenKeys(active.startKey, key) + 1;
  const noonUtc = zonedInstant(year, month0, day, 12, 0, 0, location.timezone || DEFAULT_TZ);
  const sunLon = siderealLongitude(noonUtc, 'Sun', ayanamsa);
  const nextIngressSeg = segments.find((s) => s.startKey > key) || null;

  return {
    monthIndex: active.tamilMonthIndex,
    month: active.month,
    monthEnglish: active.monthEnglish,
    monthShort: active.monthShort,
    day: dayNum,
    monthLength: active.lengthDays,
    startKey: active.startKey,
    ingress: active.ingress,
    nextIngress: nextIngressSeg ? nextIngressSeg.ingress : null,
    nextMonthEnglish: nextIngressSeg ? nextIngressSeg.monthEnglish : null,
    tamilYearIndex: active.tamilYearIndex,
    tamilYearEn: active.tamilYearEn,
    tamilYearTa: active.tamilYearTa,
    shakaYear: active.shakaYear,
    tiruvalluvarYear: active.tiruvalluvarYear,
    solarYear: active.solarYear,
    year: active.shakaYear,
    sunLongitude: sunLon,
    rule,
    method: `Drik Siddhanta (${ayanamsa}, ${rule} Sankramanam rule)`,
  };
}

export function tamilDate(date, location = { lat: 13.0827, lon: 80.2707, timezone: DEFAULT_TZ }, ayanamsa = 'lahiri', rule = 'sunset') {
  return tamilDateForTuple(date.getFullYear(), date.getMonth(), date.getDate(), location, ayanamsa, rule);
}
