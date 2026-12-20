/**
 * Nakshatra calculation module (27 lunar mansions, 13°20′ = 360/27° each).
 * Computes active nakshatra, pada (1..4), lord, exact start/end times,
 * and all nakshatras overlapping a civil day.
 */

import { siderealLongitude, searchAngleCrossing } from './astronomy.js';

export const NAK_SPAN = 360 / 27; // 13.333333...°

export const nakshatras = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

export const nakTamil = [
  'அசுவினி', 'பரணி', 'கிருத்திகை', 'ரோகிணி', 'மிருகசீரிடம்', 'திருவாதிரை',
  'புனர்பூசம்', 'பூசம்', 'ஆயில்யம்', 'மகம்', 'பூரம்', 'உத்திரம்',
  'ஹஸ்தம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'அனுஷம்', 'கேட்டை',
  'மூலம்', 'பூராடம்', 'உத்திராடம்', 'திருவோணம்', 'அவிட்டம்', 'சதயம்',
  'பூரட்டாதி', 'உத்திரட்டாதி', 'ரேவதி',
];

export const nakLords = [
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu',
  'Jupiter', 'Saturn', 'Mercury', 'Ketu', 'Venus', 'Sun',
  'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu',
  'Jupiter', 'Saturn', 'Mercury',
];

export const rashiNames = [
  'Mesha (Aries)', 'Vrishabha (Taurus)', 'Mithuna (Gemini)', 'Kataka (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrischika (Scorpio)',
  'Dhanus (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)',
];

export const rashiTamil = [
  'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்',
  'சிம்மம்', 'கன்னி', 'துலாம்', 'விருச்சிகம்',
  'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
];

export const rashiShort = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Kataka',
  'Simha', 'Kanya', 'Tula', 'Vrischika',
  'Dhanus', 'Makara', 'Kumbha', 'Meena',
];

export function getRashi(longitudeDeg) {
  const idx = Math.floor((((longitudeDeg % 360) + 360) % 360) / 30) % 12;
  return {
    index: idx,
    name: rashiNames[idx],
    short: rashiShort[idx],
    tamil: rashiTamil[idx],
    degree: (((longitudeDeg % 360) + 360) % 360) % 30,
  };
}

export function getNakshatraIndex(date, ayanamsa = 'lahiri') {
  const lon = siderealLongitude(date, 'Moon', ayanamsa);
  return (Math.floor(lon / NAK_SPAN) % 27) + 1;
}

/** Active nakshatra at instant with exact start, end, and pada (1..4). */
export function getNakshatra(date, ayanamsa = 'lahiri') {
  const fn = (d) => siderealLongitude(d, 'Moon', ayanamsa);
  const lon = fn(date);
  const n = Math.floor(lon / NAK_SPAN) % 27;
  const pada = (Math.floor((lon % NAK_SPAN) / (NAK_SPAN / 4)) % 4) + 1;
  const start = searchAngleCrossing(fn, n * NAK_SPAN, date, 'backward', 36, 2);
  const end = searchAngleCrossing(fn, ((n + 1) % 27) * NAK_SPAN, date, 'forward', 36, 2);
  return {
    index: n + 1, // 1..27
    name: nakshatras[n],
    tamil: nakTamil[n],
    pada,
    lord: nakLords[n],
    start,
    end,
  };
}

/** All nakshatras overlapping [startInstant, endInstant] in chronological order. */
export function getNakshatrasInWindow(startInstant, endInstant, ayanamsa = 'lahiri') {
  const out = [];
  let cursor = new Date(startInstant.getTime());
  let guard = 0;
  while (cursor.getTime() < endInstant.getTime() && guard < 4) {
    const nak = getNakshatra(cursor, ayanamsa);
    out.push(nak);
    if (!nak.end || nak.end.getTime() >= endInstant.getTime()) break;
    cursor = new Date(nak.end.getTime() + 60000);
    guard++;
  }
  return out;
}
