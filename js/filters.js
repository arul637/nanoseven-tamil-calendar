/** Synchronized year, month, and date filters. */
import { MONTHS, MONTHS_TA, YEAR_MIN, YEAR_MAX } from './config.js';
import { dateKey } from './date-utils.js';

export function populateFilterOptions(els, state) {
  const years = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i);
  els.year.innerHTML = years.map((y) => `<option value="${y}" ${y === state.viewYear ? 'selected' : ''}>${y}</option>`).join('');
  const names = state.language === 'ta' ? MONTHS_TA : MONTHS;
  els.month.innerHTML = names.map((name, i) => `<option value="${i}" ${i === state.viewMonth0 ? 'selected' : ''}>${name}</option>`).join('');
  if (els.date) {
    els.date.min = `${YEAR_MIN}-01-01`;
    els.date.max = `${YEAR_MAX}-12-31`;
    els.date.value = dateKey(state.selectedYear, state.selectedMonth0, state.selectedDay);
  }
}

export function syncFilterValues(els, state) {
  if (![...els.year.options].some((o) => Number(o.value) === state.viewYear)) populateFilterOptions(els, state);
  els.year.value = String(state.viewYear);
  els.month.value = String(state.viewMonth0);
  if (els.date) els.date.value = dateKey(state.selectedYear, state.selectedMonth0, state.selectedDay);
}

export function bindFilterEvents(els, callbacks) {
  els.year.addEventListener('change', () => callbacks.onMonthYearChange(Number(els.year.value), Number(els.month.value)));
  els.month.addEventListener('change', () => callbacks.onMonthYearChange(Number(els.year.value), Number(els.month.value)));
  els.date.addEventListener('change', () => { if (els.date.value) callbacks.onDatePick(els.date.value); });
}
