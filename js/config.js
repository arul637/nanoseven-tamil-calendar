/**
 * Application configuration constants.
 * No hardcoded annual festival dates are stored here.
 */

export const APP_NAME = 'Tamil Panchangam';
export const APP_SUBTITLE = 'Divine Calendar • Accurate Predictions';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTHS_TA = [
  'ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்',
  'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்',
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];

export const SUPPORTED_YEARS_QUICK = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035];
export const YEAR_MIN = 1950;
export const YEAR_MAX = 2100;

export const LOCATIONS = [
  { name: 'Chennai', tamilName: 'சென்னை', lat: 13.0827, lon: 80.2707, elevation: 6, timezone: 'Asia/Kolkata' },
  { name: 'Kanchipuram', tamilName: 'காஞ்சிபுரம்', lat: 12.8342, lon: 79.7036, elevation: 83, timezone: 'Asia/Kolkata' },
  { name: 'Coimbatore', tamilName: 'கோயம்புத்தூர்', lat: 11.0168, lon: 76.9558, elevation: 411, timezone: 'Asia/Kolkata' },
  { name: 'Madurai', tamilName: 'மதுரை', lat: 9.9252, lon: 78.1198, elevation: 134, timezone: 'Asia/Kolkata' },
  { name: 'Trichy', tamilName: 'திருச்சி', lat: 10.7905, lon: 78.7047, elevation: 88, timezone: 'Asia/Kolkata' },
  { name: 'Salem', tamilName: 'சேலம்', lat: 11.6643, lon: 78.1460, elevation: 278, timezone: 'Asia/Kolkata' },
  { name: 'Tirunelveli', tamilName: 'திருநெல்வேலி', lat: 8.7139, lon: 77.7567, elevation: 47, timezone: 'Asia/Kolkata' },
];

export const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Colombo',
  'Asia/Singapore',
  'Asia/Kuala_Lumpur',
  'Asia/Dubai',
  'Europe/London',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
  'UTC',
];

export const NAV = [
  { id: 'dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
  { id: 'calendar', icon: 'bi-calendar3', label: 'Calendar' },
  { id: 'festivals', icon: 'bi-stars', label: 'Festivals' },
  { id: 'yearly', icon: 'bi-calendar-range', label: 'Yearly Calendar' },
  { id: 'daily', icon: 'bi-moon-stars-fill', label: 'Daily Panchangam' },
  { id: 'important', icon: 'bi-bookmark-star-fill', label: 'Important Days' },
  { id: 'settings', icon: 'bi-sliders2', label: 'Settings' },
  { id: 'about', icon: 'bi-info-circle-fill', label: 'About' },
];

export const CATEGORIES = [
  'All',
  'Major Tamil Festivals',
  'Monthly Observances',
  'Ekadashi',
  'Shiva Festivals',
  'Murugan Festivals',
  'Vishnu Festivals',
  'Amavasai and Pournami',
  'Nakshatra Observances',
  'Temple Festivals',
];
