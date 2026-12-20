/**
 * Monthly Gregorian + Tamil Calendar grid renderer.
 * Displays exact Tamil solar date, daily Nakshatra, and rich visual states
 * for Major festivals, Ekadashi, Amavasai, Pournami, Pradosham, Krithigai, etc.
 */

import { MONTHS, MONTHS_TA, WEEKDAYS, WEEKDAYS_TA } from './config.js';
import {
  monthDays,
  dateKey,
  parseDateKey,
  todayInTimezone,
  key,
} from './date-utils.js';
import { getPanchangamForTuple } from './panchangam.js';
import { getYearFestivals } from './festival-engine.js';
import { getTamilMonthSegmentsForYear } from './tamil-calendar.js';

function classifyCell(events) {
  if (!events || !events.length) return { cls: '', badge: null };
  const ids = new Set(events.map((e) => e.id));
  const major = events.find((e) => e.importance === 'Major');
  const primary = major || events[0];

  let cls = ' has-event';
  if (major) {
    cls += major.tone === 'orange' ? ' state-festival-orange' : major.tone === 'gold' ? ' state-festival-gold' : ' state-major';
  } else if (ids.has('ekadashi')) {
    cls += ' state-ekadashi';
  } else if (ids.has('amavasai')) {
    cls += ' state-amavasai';
  } else if (ids.has('pournami')) {
    cls += ' state-pournami';
  } else if (ids.has('pradosham')) {
    cls += ' state-pradosham';
  } else if (ids.has('krithigai')) {
    cls += ' state-krithigai';
  } else if (ids.has('sashti') || ids.has('sankatahara-chaturthi')) {
    cls += ' state-special';
  } else if (ids.has('maasa-pirappu')) {
    cls += ' state-ingress';
  }

  return { cls, badge: primary };
}

function getTamilSpanLabel(year, month0, location, options, lang) {
  const firstKey = dateKey(year, month0, 1);
  const lastKey = dateKey(year, month0, monthDays(year, month0));
  const first = getPanchangamForTuple(year, month0, 1, location, options).tamil;
  const last = getPanchangamForTuple(year, month0, monthDays(year, month0), location, options).tamil;

  const segments = getTamilMonthSegmentsForYear(year, location, options.ayanamsa, options.sankramanaRule);
  const spanned = segments.filter((s) => s.startKey <= lastKey && (s.endKey ? s.endKey >= firstKey : true));

  if (spanned.length >= 2) {
    const a = spanned[0];
    const b = spanned[spanned.length - 1];
    return lang === 'ta'
      ? `${a.month} – ${b.month} · ${b.tamilYearTa}`
      : `${a.monthEnglish} – ${b.monthEnglish} · ${b.tamilYearEn}`;
  }
  return lang === 'ta'
    ? `${first.month} · ${first.tamilYearTa}`
    : `${first.monthEnglish} – ${last.monthEnglish === first.monthEnglish ? '' : last.monthEnglish} · ${first.tamilYearEn}`;
}

export function renderCalendar(state, els, callbacks) {
  const y = state.viewYear;
  const m = state.viewMonth0;
  const lang = state.language;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };

  // Warm festival caches for current month (and boundary months if needed)
  getYearFestivals(y, state.location, options);

  const firstDow = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const count = monthDays(y, m);
  const prevMonthDays = monthDays(y, m - 1);
  const totalCells = firstDow + count > 35 ? 42 : 35;

  const todayKey = key(todayInTimezone(state.location.timezone));
  const selectedKey = dateKey(state.selectedYear, state.selectedMonth0, state.selectedDay);

  if (els.title) {
    els.title.textContent = `${(lang === 'ta' ? MONTHS_TA : MONTHS)[m]} ${y}`;
  }
  if (els.weekdays) {
    const wd = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS;
    els.weekdays.innerHTML = wd.map((w, i) => `<div class="${i === 0 ? 'sun' : ''}">${w}</div>`).join('');
  }

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const offset = i - firstDow + 1;
    let cy = y;
    let cm = m;
    let cd = offset;
    let inside = true;

    if (offset < 1) {
      cm = m - 1;
      if (cm < 0) {
        cm = 11;
        cy = y - 1;
      }
      cd = prevMonthDays + offset;
      inside = false;
    } else if (offset > count) {
      cm = m + 1;
      if (cm > 11) {
        cm = 0;
        cy = y + 1;
      }
      cd = offset - count;
      inside = false;
    }

    const dk = dateKey(cy, cm, cd);
    const p = getPanchangamForTuple(cy, cm, cd, state.location, options);
    const isToday = dk === todayKey;
    const isSelected = dk === selectedKey;
    const { cls, badge } = classifyCell(p.events);
    const dow = i % 7;

    const tamilText = lang === 'ta' ? `${p.tamil.month} ${p.tamil.day}` : `${p.tamil.monthShort} ${p.tamil.day}`;
    const nakText = lang === 'ta' ? p.nakshatra.tamil : p.nakshatra.name;
    const eventText = badge ? (lang === 'ta' ? badge.ta : badge.name) : '';
    const extraCount = p.events.length > 1 ? p.events.length - 1 : 0;
    const eventIcon = badge?.id === 'krithigai' ? '✦ ' : '';

    // Tiny icons for moon phases / key observances
    const hasAmavasai = p.events.some((e) => e.id === 'amavasai');
    const hasPournami = p.events.some((e) => e.id === 'pournami');
    const moonDot = hasAmavasai
      ? '<span class="moon-glyph new" title="Amavasai" aria-label="Amavasai">🌑</span>'
      : hasPournami
        ? '<span class="moon-glyph full" title="Pournami" aria-label="Pournami">🌕</span>'
        : '';

    const ariaParts = [dk, `${p.tamil.monthEnglish} ${p.tamil.day}`, p.nakshatra.name];
    if (badge) ariaParts.push(badge.name);

    cells.push(`
      <button
        type="button"
        class="calendar-day${inside ? '' : ' outside'}${dow === 0 ? ' is-sunday' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}${cls}"
        role="gridcell"
        aria-selected="${isSelected}"
        aria-label="${ariaParts.join(', ')}"
        data-date="${dk}"
      >
        <div class="day-top">
          <b class="gregorian">${cd}</b>
          ${isToday ? '<span class="today-marker">Today</span>' : ''}
          ${moonDot}
        </div>
        <span class="tamil-date">${tamilText}</span>
        <span class="nakshatra-mini">${nakText}</span>
        ${
          eventText
            ? `<span class="day-event ${badge.importance === 'Major' ? 'major' : ''}" title="${escapeTitle(p.events.map((e) => e.name).join(' • '))}">${eventIcon}${eventText}${extraCount ? ` +${extraCount}` : ''}</span>`
            : ''
        }
      </button>
    `);
  }

  els.grid.innerHTML = cells.join('');

  if (els.monthLabel) {
    els.monthLabel.textContent = getTamilSpanLabel(y, m, state.location, options, lang);
  }

  // Event delegation on grid
  els.grid.onclick = (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn) return;
    const tuple = parseDateKey(btn.dataset.date);
    if (tuple) callbacks.onSelectDate(tuple.year, tuple.month0, tuple.day, true);
  };
}

function escapeTitle(s) {
  return String(s).replace(/"/g, '&quot;');
}
