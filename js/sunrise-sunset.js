/**
 * Sunrise, sunset, moonrise, and moonset wrappers using observer coordinates and timezone.
 */

import { sunTimesForDate, moonTimesForDate } from './astronomy.js';

export function getLuminaries(date, location) {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const sun = sunTimesForDate(y, m, d, location);
  const moon = moonTimesForDate(y, m, d, location);
  return { ...sun, ...moon };
}

export function getLuminariesForTuple(year, month0, day, location) {
  return {
    ...sunTimesForDate(year, month0, day, location),
    ...moonTimesForDate(year, month0, day, location),
  };
}
