/**
 * Location registry & coordinate parser.
 * Supports Tamil Nadu presets and custom lat/lon/timezone entries.
 */

import { LOCATIONS } from './config.js';
import { validateTimeZone, DEFAULT_TZ } from './date-utils.js';

export function getPresets() {
  return LOCATIONS.map((loc) => ({ ...loc }));
}

export function resolveLocation(name, customLocation = null) {
  if (name === 'Custom' && customLocation && Number.isFinite(customLocation.lat) && Number.isFinite(customLocation.lon)) {
    return {
      ...customLocation,
      name: customLocation.name || 'Custom',
      timezone: validateTimeZone(customLocation.timezone) ? customLocation.timezone : DEFAULT_TZ,
    };
  }
  const found = LOCATIONS.find((loc) => loc.name === name);
  if (found) return { ...found };
  return { ...LOCATIONS[0] };
}

export function parseCoordinates(input, timezone = DEFAULT_TZ, customName = 'Custom Location') {
  const cleaned = String(input || '').trim();
  const parts = cleaned.split(/[,\s]+/).filter(Boolean).map(Number);
  if (parts.length < 2 || parts.slice(0, 2).some((n) => !Number.isFinite(n))) {
    throw new Error('Enter valid latitude and longitude, e.g. "13.08, 80.27".');
  }
  const [lat, lon] = parts;
  if (lat < -66 || lat > 66) {
    throw new Error('Latitude must be between -66° and 66° for standard sunrise/sunset calculations.');
  }
  if (lon < -180 || lon > 180) {
    throw new Error('Longitude must be between -180° and 180°.');
  }
  const tz = validateTimeZone(timezone) ? timezone : DEFAULT_TZ;
  return {
    name: customName.trim() || 'Custom Location',
    tamilName: customName.trim() || 'தனிப்பயன் ஊர்',
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    elevation: 0,
    timezone: tz,
    isCustom: true,
  };
}

export function formatCoords(location) {
  return `${location.lat.toFixed(2)}, ${location.lon.toFixed(2)}`;
}
