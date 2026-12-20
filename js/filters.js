/**
 * Synchronized Year / Month / Date / Location / Coordinate filters.
 */

import { MONTHS, MONTHS_TA, LOCATIONS, SUPPORTED_YEARS_QUICK, YEAR_MIN, YEAR_MAX } from './config.js';
import { dateKey } from './date-utils.js';
import { formatCoords } from './location.js';

export function populateFilterOptions(els, state) {
  const yearsSet = new Set(SUPPORTED_YEARS_QUICK);
  const currentYear = state.viewYear;
  for (let y = Math.min(2025, currentYear); y <= Math.max(2040, currentYear); y++) {
    yearsSet.add(y);
  }
  const years = Array.from(yearsSet).sort((a, b) => a - b);

  // Also ensure any custom entered year appears
  els.year.innerHTML = years
    .map((y) => `<option value="${y}" ${y === state.viewYear ? 'selected' : ''}>${y}</option>`)
    .join('');

  const mNames = state.language === 'ta' ? MONTHS_TA : MONTHS;
  els.month.innerHTML = mNames
    .map((name, i) => `<option value="${i}" ${i === state.viewMonth0 ? 'selected' : ''}>${name}</option>`)
    .join('');

  const locOptions = LOCATIONS.map((loc) => {
    const label = state.language === 'ta' ? loc.tamilName : loc.name;
    return `<option value="${loc.name}">${label}</option>`;
  });
  if (state.location.isCustom) {
    locOptions.push(`<option value="Custom">${state.location.name} (${formatCoords(state.location)})</option>`);
  }
  els.location.innerHTML = locOptions.join('');
  els.location.value = state.location.isCustom ? 'Custom' : state.location.name;

  if (els.date) {
    els.date.min = `${YEAR_MIN}-01-01`;
    els.date.max = `${YEAR_MAX}-12-31`;
    els.date.value = dateKey(state.selectedYear, state.selectedMonth0, state.selectedDay);
  }
  if (els.coordinates) {
    els.coordinates.value = formatCoords(state.location);
  }
}

export function syncFilterValues(els, state) {
  if (![...els.year.options].some((o) => Number(o.value) === state.viewYear)) {
    populateFilterOptions(els, state);
    return;
  }
  els.year.value = String(state.viewYear);
  els.month.value = String(state.viewMonth0);
  if (els.date) {
    els.date.value = dateKey(state.selectedYear, state.selectedMonth0, state.selectedDay);
  }
  if (els.location) {
    els.location.value = state.location.isCustom ? 'Custom' : state.location.name;
  }
  if (els.coordinates) {
    els.coordinates.value = formatCoords(state.location);
  }
}

export function bindFilterEvents(els, callbacks) {
  els.year.addEventListener('change', () => {
    const y = Math.min(YEAR_MAX, Math.max(YEAR_MIN, Number(els.year.value)));
    callbacks.onMonthYearChange(y, Number(els.month.value));
  });

  els.month.addEventListener('change', () => {
    callbacks.onMonthYearChange(Number(els.year.value), Number(els.month.value));
  });

  els.date.addEventListener('change', () => {
    if (els.date.value) callbacks.onDatePick(els.date.value);
  });

  els.location.addEventListener('change', () => {
    callbacks.onLocationChange(els.location.value);
  });

  els.applyCoordinates.addEventListener('click', () => {
    callbacks.onCoordinatesApply(els.coordinates.value);
  });

  els.coordinates.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      callbacks.onCoordinatesApply(els.coordinates.value);
    }
  });

  if (els.jumpYearBtn && els.customYearInput) {
    const jump = () => {
      const y = parseInt(els.customYearInput.value, 10);
      if (Number.isFinite(y) && y >= YEAR_MIN && y <= YEAR_MAX) {
        callbacks.onMonthYearChange(y, Number(els.month.value));
        els.customYearInput.value = '';
      }
    };
    els.jumpYearBtn.addEventListener('click', jump);
    els.customYearInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        jump();
      }
    });
  }
}
