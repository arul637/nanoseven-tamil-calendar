/**
 * Karana calculation module (11 karanas across 60 half-tithis of 6° each).
 * Fixed karanas: Kimstughna (half 0), Shakuni (57), Chatushpada (58), Naga (59).
 * Repeating movable karanas (halves 1..56): Bava, Balava, Kaulava, Taitila, Garaja, Vanija, Vishti (Bhadra).
 */

import { lunarElongation, searchAngleCrossing } from './astronomy.js';

export const MOVING_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
export const MOVING_KARANAS_TA = ['பவம்', 'பாலவம்', 'கௌலவம்', 'தைதுலம்', 'கரசை', 'வணிசை', 'பத்திரை (விஷ்டி)'];

export const FIXED_KARANAS = {
  0: { name: 'Kimstughna', tamil: 'கிம்ஸ்துக்னம்' },
  57: { name: 'Shakuni', tamil: 'சகுனி' },
  58: { name: 'Chatushpada', tamil: 'சதுஷ்பாதம்' },
  59: { name: 'Naga', tamil: 'நாகவம்' },
};

export function karanaByHalf(halfIndex) {
  const h = ((halfIndex % 60) + 60) % 60;
  if (FIXED_KARANAS[h]) return { index: h + 1, ...FIXED_KARANAS[h], fixed: true };
  const m = (h - 1) % 7;
  return { index: h + 1, name: MOVING_KARANAS[m], tamil: MOVING_KARANAS_TA[m], fixed: false };
}

export function getKarana(date) {
  const elong = lunarElongation(date);
  const half = Math.floor(elong / 6) % 60;
  const info = karanaByHalf(half);
  const start = searchAngleCrossing(lunarElongation, half * 6, date, 'backward', 24, 1);
  const end = searchAngleCrossing(lunarElongation, ((half + 1) % 60) * 6, date, 'forward', 24, 1);
  return { ...info, start, end };
}

export function getKaranasInWindow(startInstant, endInstant) {
  const out = [];
  let cursor = new Date(startInstant.getTime());
  let guard = 0;
  while (cursor.getTime() < endInstant.getTime() && guard < 5) {
    const k = getKarana(cursor);
    out.push(k);
    if (!k.end || k.end.getTime() >= endInstant.getTime()) break;
    cursor = new Date(k.end.getTime() + 60000);
    guard++;
  }
  return out;
}
