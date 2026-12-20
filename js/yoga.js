/**
 * Yoga calculation module (27 yogas based on sum of sidereal Sun + Moon longitudes).
 */

import { yogaLongitude, searchAngleCrossing } from './astronomy.js';

export const YOGA_SPAN = 360 / 27;

export const yogaNames = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda',
  'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva',
  'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla',
  'Brahma', 'Indra', 'Vaidhriti',
];

export const yogaTamil = [
  'விஷ்கம்பம்', 'ப்ரீதி', 'ஆயுஷ்மான்', 'சௌபாக்கியம்', 'சோபனம்', 'அதிகண்டம்',
  'சுகர்மா', 'திருதி', 'சூலம்', 'கண்டம்', 'விருத்தி', 'துருவம்',
  'வியாகாதம்', 'ஹர்ஷணம்', 'வஜ்ரம்', 'சித்தி', 'வியதீபாதம்', 'வரியான்',
  'பரிகம்', 'சிவம்', 'சித்தம்', 'சாத்தியம்', 'சுபம்', 'சுக்லம்',
  'பிரம்மம்', 'ஐந்திரம்', 'வைதிருதி',
];

export function getYoga(date, ayanamsa = 'lahiri') {
  const fn = (d) => yogaLongitude(d, ayanamsa);
  const val = fn(date);
  const n = Math.floor(val / YOGA_SPAN) % 27;
  const start = searchAngleCrossing(fn, n * YOGA_SPAN, date, 'backward', 36, 2);
  const end = searchAngleCrossing(fn, ((n + 1) % 27) * YOGA_SPAN, date, 'forward', 36, 2);
  return {
    index: n + 1,
    name: yogaNames[n],
    tamil: yogaTamil[n],
    start,
    end,
  };
}
