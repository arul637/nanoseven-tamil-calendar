/**
 * Tithi calculation module (30 lunar tithis, 12° Moon-Sun elongation each).
 * Computes exact start/end instants and all tithi segments intersecting a day.
 */

import { lunarElongation, searchAngleCrossing, searchMoonPhase } from './astronomy.js';

export const tithiNames = [
  'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashti', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi', 'Pournami',
  'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashti', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi', 'Amavasai',
];

export const tithiTamil = [
  'பிரதமை', 'துவிதியை', 'திருதியை', 'சதுர்த்தி', 'பஞ்சமி',
  'சஷ்டி', 'சப்தமி', 'அஷ்டமி', 'நவமி', 'தசமி',
  'ஏகாதசி', 'துவாதசி', 'திரயோதசி', 'சதுர்த்தசி', 'பௌர்ணமி',
  'பிரதமை', 'துவிதியை', 'திருதியை', 'சதுர்த்தி', 'பஞ்சமி',
  'சஷ்டி', 'சப்தமி', 'அஷ்டமி', 'நவமி', 'தசமி',
  'ஏகாதசி', 'துவாதசி', 'திரயோதசி', 'சதுர்த்தசி', 'அமாவாசை',
];

export const PAKSHA_EN = {
  shukla: 'Shukla Paksha (Valarpirai)',
  krishna: 'Krishna Paksha (Theipirai)',
};

export const PAKSHA_TA = {
  shukla: 'சுக்ல பக்ஷம் (வளர்பிறை)',
  krishna: 'கிருஷ்ண பக்ஷம் (தேய்பிறை)',
};

export function tithiInfo(index0, start = null, end = null) {
  const n = ((index0 % 30) + 30) % 30;
  const isShukla = n < 15;
  return {
    index: n + 1, // 1..30
    number: isShukla ? n + 1 : n - 14, // 1..15 within paksha
    name: tithiNames[n],
    tamil: tithiTamil[n],
    pakshaKey: isShukla ? 'shukla' : 'krishna',
    paksha: isShukla ? PAKSHA_EN.shukla : PAKSHA_EN.krishna,
    pakshaShort: isShukla ? 'Shukla' : 'Krishna',
    pakshaTamil: isShukla ? PAKSHA_TA.shukla : PAKSHA_TA.krishna,
    pakshaTamilShort: isShukla ? 'வளர்பிறை' : 'தேய்பிறை',
    start,
    end,
  };
}

/** Tithi active at a specific UTC Date instant, with exact start and end times. */
export function getTithi(date) {
  const elong = lunarElongation(date);
  const n = Math.floor(elong / 12) % 30;
  const start = searchAngleCrossing(lunarElongation, n * 12, date, 'backward', 36, 2);
  const end = searchAngleCrossing(lunarElongation, ((n + 1) % 30) * 12, date, 'forward', 36, 2);
  return tithiInfo(n, start, end);
}

/** Fast tithi index (1..30) at a specific instant without boundary search. */
export function getTithiIndex(date) {
  return (Math.floor(lunarElongation(date) / 12) % 30) + 1;
}

/** All tithis overlapping [startInstant, endInstant] in chronological order. */
export function getTithisInWindow(startInstant, endInstant) {
  const out = [];
  let cursor = new Date(startInstant.getTime());
  let guard = 0;
  while (cursor.getTime() < endInstant.getTime() && guard < 5) {
    const t = getTithi(cursor);
    out.push(t);
    if (!t.end || t.end.getTime() >= endInstant.getTime()) break;
    cursor = new Date(t.end.getTime() + 60000);
    guard++;
  }
  return out;
}

/** Find all exact instants when Moon-Sun elongation equals targetDeg inside [startDate, endDate]. */
export function findTithiInstantsInRange(targetDeg, startDate, endDate) {
  const results = [];
  let cursor = new Date(startDate.getTime() - 24 * 3600000);
  const endMs = endDate.getTime();
  let guard = 0;
  while (cursor.getTime() <= endMs && guard < 20) {
    const hit = searchMoonPhase(targetDeg, cursor, 35);
    if (!hit) break;
    if (hit.getTime() >= startDate.getTime() && hit.getTime() <= endMs) {
      results.push(hit);
    }
    if (hit.getTime() > endMs) break;
    cursor = new Date(hit.getTime() + 20 * 86400000);
    guard++;
  }
  return results;
}
