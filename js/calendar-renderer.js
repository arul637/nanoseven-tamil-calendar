/**
 * Re-export calendar renderer plus Yearly Calendar Overview and Daily Panchangam views.
 */

export { renderCalendar } from './calendar.js';

import { MONTHS, MONTHS_TA, WEEKDAYS_LONG } from './config.js';
import {
  monthDays,
  dateKey,
  parseDateKey,
  formatTime,
  formatTimeWithDay,
  addDaysToKey,
} from './date-utils.js';
import { getYearFestivals } from './festival-engine.js';
import { getTamilMonthSegmentsForYear } from './tamil-calendar.js';
import { getPanchangamForTuple } from './panchangam.js';
import { t } from './language.js';

/** Render the 12-month Yearly Calendar page. */
export function renderYearlyCalendar(root, state, callbacks) {
  const y = state.viewYear;
  const lang = state.language;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const { all } = getYearFestivals(y, state.location, options);
  const segments = getTamilMonthSegmentsForYear(y, state.location, options.ayanamsa, options.sankramanaRule);
  const majorAll = all.filter((e) => e.importance === 'Major');
  const mNames = lang === 'ta' ? MONTHS_TA : MONTHS;

  const cards = Array.from({ length: 12 }, (_, m) => {
    const days = monthDays(y, m);
    const firstKey = dateKey(y, m, 1);
    const lastKey = dateKey(y, m, days);
    const monthSegs = segments.filter((s) => s.startKey <= lastKey && (s.endKey ? s.endKey >= firstKey : true));
    const tamilSpan = monthSegs
      .map((s) => (lang === 'ta' ? s.month : s.monthEnglish))
      .join(' – ');
    const monthMajor = majorAll.filter((e) => e.month0 === m);
    const monthAmavasai = all.find((e) => e.month0 === m && e.id === 'amavasai');
    const monthPournami = all.find((e) => e.month0 === m && e.id === 'pournami');

    return `
      <article class="glass year-card" data-month="${m}" tabindex="0" role="button" aria-label="${mNames[m]} ${y}">
        <div class="year-card-head">
          <h3>${mNames[m]}</h3>
          <span class="pill pill-blue">${days}d</span>
        </div>
        <div class="year-tamil-span">${tamilSpan}</div>
        <div class="year-mini-row">
          ${monthAmavasai ? `<span>● ${monthAmavasai.day}</span>` : ''}
          ${monthPournami ? `<span>○ ${monthPournami.day}</span>` : ''}
        </div>
        <ul class="year-events">
          ${
            monthMajor.length
              ? monthMajor.slice(0, 4).map(
                  (e) => `<li><b>${e.day}</b> ${lang === 'ta' ? e.ta : e.name}</li>`
                ).join('')
              : `<li class="muted-li">${lang === 'ta' ? 'மாதாந்திர விரதங்கள்' : 'Monthly observances'}</li>`
          }
          ${monthMajor.length > 4 ? `<li class="more-li">+${monthMajor.length - 4} more</li>` : ''}
        </ul>
      </article>
    `;
  }).join('');

  const summaryRows = majorAll
    .map(
      (e) => `
        <tr data-open-date="${e.dateKey}" class="clickable-row">
          <td><b>${e.dateKey}</b></td>
          <td class="tamil-text">${e.icon} ${lang === 'ta' ? e.ta : e.name}</td>
          <td>${lang === 'ta' ? e.name : e.ta}</td>
          <td><span class="pill pill-${e.tone === 'orange' ? 'orange' : 'red'}">${e.importance}</span></td>
        </tr>
      `
    )
    .join('');

  root.innerHTML = `
    <div class="page-tools glass">
      <div class="tool-left">
        <button type="button" class="icon-button" id="yearly-prev" aria-label="Previous year">←</button>
        <strong class="yearly-heading">${y}</strong>
        <button type="button" class="icon-button" id="yearly-next" aria-label="Next year">→</button>
      </div>
      <div class="tool-right">
        <button type="button" class="button" id="yearly-ics">${t(lang, 'exportYearIcs')}</button>
        <button type="button" class="button button-primary" id="yearly-print">${t(lang, 'printYear')}</button>
      </div>
    </div>
    <div class="year-grid">${cards}</div>
    <article class="glass panel-card mt-18">
      <div class="section-heading">
        <div>
          <div class="eyebrow">${y} • ${state.location.name.toUpperCase()}</div>
          <h3>${lang === 'ta' ? 'முக்கிய திருவிழாக்கள் பட்டியல்' : 'Major Festivals Summary'} (${majorAll.length})</h3>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t(lang, 'date')}</th>
              <th>${lang === 'ta' ? 'திருவிழா' : 'Festival'}</th>
              <th>${lang === 'ta' ? 'English' : 'Tamil'}</th>
              <th>${t(lang, 'importance')}</th>
            </tr>
          </thead>
          <tbody>${summaryRows}</tbody>
        </table>
      </div>
    </article>
  `;

  root.querySelector('#yearly-prev').onclick = () => callbacks.onYearChange(y - 1);
  root.querySelector('#yearly-next').onclick = () => callbacks.onYearChange(y + 1);
  root.querySelector('#yearly-print').onclick = () => window.print();
  root.querySelector('#yearly-ics').onclick = () => callbacks.onExportYearIcs(y, majorAll);
  root.querySelectorAll('[data-month]').forEach((card) => {
    const go = () => callbacks.onOpenMonth(y, Number(card.dataset.month));
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });
  root.querySelectorAll('[data-open-date]').forEach((row) => {
    row.addEventListener('click', () => {
      const tuple = parseDateKey(row.dataset.openDate);
      if (tuple) callbacks.onSelectDate(tuple.year, tuple.month0, tuple.day, true);
    });
  });
}

/** Render the standalone Daily Panchangam view. */
export function renderDailyView(root, state, callbacks) {
  const lang = state.language;
  const tz = state.location.timezone;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const p = getPanchangamForTuple(state.selectedYear, state.selectedMonth0, state.selectedDay, state.location, options);
  const mName = (lang === 'ta' ? MONTHS_TA : MONTHS)[p.month0];
  const weekdayLabel = lang === 'ta' ? p.weekdayTamil : WEEKDAYS_LONG[p.weekday];

  const row = (label, value, sub = '') => `
    <div class="daily-row">
      <span>${label}</span>
      <div><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>
    </div>
  `;

  root.innerHTML = `
    <div class="page-tools glass">
      <div class="tool-left">
        <button type="button" class="icon-button" id="daily-prev" aria-label="${t(lang, 'prevDay')}">←</button>
        <input type="date" id="daily-date-pick" value="${p.dateKey}" aria-label="Select date">
        <button type="button" class="icon-button" id="daily-next" aria-label="${t(lang, 'nextDay')}">→</button>
      </div>
      <div class="tool-right">
        <button type="button" class="button" id="daily-copy">${t(lang, 'copyDetails')}</button>
        <button type="button" class="button button-primary" id="daily-print">${t(lang, 'print')}</button>
      </div>
    </div>

    <article class="glass daily-hero">
      <div>
        <div class="eyebrow">${p.location.name.toUpperCase()} • ${tz}</div>
        <h2>${p.day} ${mName} ${p.year}</h2>
        <p>${weekdayLabel} · <span class="tamil-accent">${p.tamil.month} ${p.tamil.day}</span> (${p.tamil.monthEnglish} ${p.tamil.day}) · ${p.tamil.tamilYearTa} (${p.tamil.tamilYearEn})</p>
      </div>
      <div class="daily-hero-badges">
        <span class="pill pill-gold">${lang === 'ta' ? p.tithi.tamil : p.tithi.name}</span>
        <span class="pill pill-magenta">${lang === 'ta' ? p.nakshatra.tamil : p.nakshatra.name}</span>
      </div>
    </article>

    <div class="daily-layout">
      <article class="glass daily-card">
        <h3>${t(lang, 'todaysPanchangam')}</h3>
        ${row(t(lang, 'tithi'), `${p.tithi.name} · ${p.tithi.tamil}`, `${formatTimeWithDay(p.tithi.start, p.dateKey, tz)} → ${formatTimeWithDay(p.tithi.end, p.dateKey, tz)}`)}
        ${row(t(lang, 'paksha'), lang === 'ta' ? p.tithi.pakshaTamil : p.tithi.paksha)}
        ${row(t(lang, 'nakshatra'), `${p.nakshatra.name} · ${p.nakshatra.tamil} (Pada ${p.nakshatra.pada})`, `${formatTimeWithDay(p.nakshatra.start, p.dateKey, tz)} → ${formatTimeWithDay(p.nakshatra.end, p.dateKey, tz)}`)}
        ${row(t(lang, 'yoga'), `${p.yoga.name} · ${p.yoga.tamil}`, `${formatTimeWithDay(p.yoga.start, p.dateKey, tz)} → ${formatTimeWithDay(p.yoga.end, p.dateKey, tz)}`)}
        ${row(t(lang, 'karana'), `${p.karana.name} · ${p.karana.tamil}`, `${formatTimeWithDay(p.karana.start, p.dateKey, tz)} → ${formatTimeWithDay(p.karana.end, p.dateKey, tz)}`)}
        ${row(t(lang, 'moonRashi'), `${p.moonRashi.short} · ${p.moonRashi.tamil}`)}
        ${row(t(lang, 'sunRashi'), `${p.sunRashi.short} · ${p.sunRashi.tamil}`)}
      </article>

      <article class="glass daily-card">
        <h3>${t(lang, 'sunMoonTimings')} · ${tz}</h3>
        ${row(t(lang, 'sunrise'), formatTime(p.sun.sunrise, tz))}
        ${row(t(lang, 'sunset'), formatTime(p.sun.sunset, tz))}
        ${row(t(lang, 'moonrise'), formatTime(p.sun.moonrise, tz))}
        ${row(t(lang, 'moonset'), formatTime(p.sun.moonset, tz))}
        <h3 class="mt-18">${t(lang, 'importantTimings')}</h3>
        ${row(t(lang, 'rahuKalam'), p.timings.rahuKalam ? `${formatTime(p.timings.rahuKalam.start, tz)} – ${formatTime(p.timings.rahuKalam.end, tz)}` : '—')}
        ${row(t(lang, 'yamagandam'), p.timings.yamagandam ? `${formatTime(p.timings.yamagandam.start, tz)} – ${formatTime(p.timings.yamagandam.end, tz)}` : '—')}
        ${row(t(lang, 'kuligai'), p.timings.kuligai ? `${formatTime(p.timings.kuligai.start, tz)} – ${formatTime(p.timings.kuligai.end, tz)}` : '—')}
        ${row(t(lang, 'nallaNeram'), p.timings.nallaNeram.length ? p.timings.nallaNeram.map((w) => `${formatTime(w.start, tz)}–${formatTime(w.end, tz)}`).join(' | ') : '—')}
        ${row(t(lang, 'abhijit'), p.timings.abhijit?.start ? `${formatTime(p.timings.abhijit.start, tz)} – ${formatTime(p.timings.abhijit.end, tz)}` : (p.timings.abhijit?.note || '—'))}
        ${row(t(lang, 'pradoshaKalam'), p.timings.pradoshaKalam ? `${formatTime(p.timings.pradoshaKalam.start, tz)} – ${formatTime(p.timings.pradoshaKalam.end, tz)}` : '—')}
      </article>
    </div>

    <article class="glass panel-card mt-18">
      <h3>${t(lang, 'importantEvents')}</h3>
      ${
        p.events.length
          ? `<div class="event-card-list">${p.events
              .map(
                (e) => `
                <div class="event-detail-box tone-${e.tone}">
                  <div class="event-detail-head">
                    <span>${e.icon}</span>
                    <div><b>${e.name}</b><small>${e.ta}</small></div>
                    <span class="pill pill-${e.tone === 'orange' ? 'orange' : e.tone === 'gold' ? 'gold' : 'red'}">${e.importance}</span>
                  </div>
                  <p>${e.description}</p>
                  <div class="event-meta-line"><b>${t(lang, 'deity')}:</b> ${e.deity} &nbsp;•&nbsp; <b>${t(lang, 'rule')}:</b> ${e.rule}</div>
                </div>`
              )
              .join('')}</div>`
          : `<p class="empty-state">${t(lang, 'noEvents')}</p>`
      }
    </article>
  `;

  root.querySelector('#daily-prev').onclick = () => {
    const t0 = parseDateKey(addDaysToKey(p.dateKey, -1));
    callbacks.onSelectDate(t0.year, t0.month0, t0.day, false);
  };
  root.querySelector('#daily-next').onclick = () => {
    const t0 = parseDateKey(addDaysToKey(p.dateKey, 1));
    callbacks.onSelectDate(t0.year, t0.month0, t0.day, false);
  };
  root.querySelector('#daily-date-pick').onchange = (e) => {
    const t0 = parseDateKey(e.target.value);
    if (t0) callbacks.onSelectDate(t0.year, t0.month0, t0.day, false);
  };
  root.querySelector('#daily-print').onclick = () => window.print();
  root.querySelector('#daily-copy').onclick = (e) => callbacks.onCopyPanchangam(p, e.currentTarget);
}
