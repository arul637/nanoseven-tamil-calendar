/**
 * Detailed Panchangam Modal and Festival Information Modal.
 * Includes full transitions, Sun/Moon timings, Muhurtas, ICS export, Print, Copy.
 */

import { MONTHS, MONTHS_TA, WEEKDAYS_LONG } from './config.js';
import {
  formatTime,
  formatTimeWithDay,
  addDaysToKey,
  parseDateKey,
} from './date-utils.js';
import { getPanchangamForTuple } from './panchangam.js';
import { AYANAMSA_OPTIONS } from './astronomy.js';
import { t } from './language.js';

function rangeStr(seg, tz) {
  if (!seg || !seg.start || !seg.end) return '—';
  return `${formatTime(seg.start, tz)} – ${formatTime(seg.end, tz)}`;
}

export function buildIcsForDay(p) {
  const dt = p.dateKey.replaceAll('-', '');
  const nextDt = addDaysToKey(p.dateKey, 1).replaceAll('-', '');
  const summary = p.events.length
    ? p.events.map((e) => e.name).join(', ')
    : `${p.tamil.monthEnglish} ${p.tamil.day} — ${p.tithi.name}`;
  const desc = [
    `Tamil Date: ${p.tamil.monthEnglish} ${p.tamil.day} (${p.tamil.month} ${p.tamil.day})`,
    `Tamil Year: ${p.tamil.tamilYearEn}`,
    `Tithi: ${p.tithi.name} (${p.tithi.pakshaShort})`,
    `Nakshatra: ${p.nakshatra.name} (Pada ${p.nakshatra.pada})`,
    `Yoga: ${p.yoga.name}`,
    `Karana: ${p.karana.name}`,
    `Sunrise: ${formatTime(p.sun.sunrise, p.location.timezone)}`,
    `Location: ${p.location.name} (${p.location.lat}, ${p.location.lon})`,
  ].join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tamil Panchangam//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${dt}-${p.location.name.replace(/\s+/g, '')}@tamil-panchangam`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}`,
    `DTSTART;VALUE=DATE:${dt}`,
    `DTEND;VALUE=DATE:${nextDt}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildIcsForYear(year, events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tamil Panchangam//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:Tamil Panchangam Festivals ${year}`,
  ];
  for (const e of events) {
    const dt = e.dateKey.replaceAll('-', '');
    const nextDt = addDaysToKey(e.dateKey, 1).replaceAll('-', '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}-${dt}@tamil-panchangam`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dt}`,
      `DTEND;VALUE=DATE:${nextDt}`,
      `SUMMARY:${e.name} (${e.ta})`,
      `DESCRIPTION:${String(e.description || '').replace(/\r?\n/g, ' ')}`,
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadTextFile(filename, content, mime = 'text/calendar;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatCopySummary(p) {
  const tz = p.location.timezone;
  return [
    `${p.dateKey} (${WEEKDAYS_LONG[p.weekday]}) — ${p.location.name} (${tz})`,
    `Tamil Date: ${p.tamil.month} ${p.tamil.day} (${p.tamil.monthEnglish} ${p.tamil.day}) · ${p.tamil.tamilYearEn}`,
    `Tithi: ${p.tithi.name} (${p.tithi.tamil}) — ${p.tithi.pakshaShort}`,
    `Nakshatra: ${p.nakshatra.name} (${p.nakshatra.tamil}) Pada ${p.nakshatra.pada}`,
    `Yoga: ${p.yoga.name} | Karana: ${p.karana.name}`,
    `Moon Rashi: ${p.moonRashi.short} | Sun Rashi: ${p.sunRashi.short}`,
    `Sunrise: ${formatTime(p.sun.sunrise, tz)} | Sunset: ${formatTime(p.sun.sunset, tz)}`,
    `Rahu Kalam: ${rangeStr(p.timings.rahuKalam, tz)}`,
    p.events.length ? `Observances: ${p.events.map((e) => `${e.name} (${e.ta})`).join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function openDayModal(year, month0, day, state, dialog, content, callbacks) {
  const lang = state.language;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const p = getPanchangamForTuple(year, month0, day, state.location, options);
  const tz = p.location.timezone;
  const mName = (lang === 'ta' ? MONTHS_TA : MONTHS)[p.month0];
  const weekdayLabel = lang === 'ta' ? p.weekdayTamil : WEEKDAYS_LONG[p.weekday];
  const ayanObj = AYANAMSA_OPTIONS.find((a) => a.id === p.ayanamsaSystem) || AYANAMSA_OPTIONS[0];

  const tile = (label, value, sub = '', extra = '') => `
    <div class="detail-tile">
      <span>${label}</span>
      <b>${value}</b>
      ${sub ? `<small>${sub}</small>` : ''}
      ${extra ? `<small class="tile-time">${extra}</small>` : ''}
    </div>
  `;

  const transitionChips = (items, labelFn) =>
    items.length > 1
      ? `<div class="transition-strip">${items
          .map(
            (it) => `<span class="trans-chip">${labelFn(it)} <small>${formatTimeWithDay(it.end, p.dateKey, tz)}</small></span>`
          )
          .join('')}</div>`
      : '';

  const festivalsHtml = p.events.length
    ? p.events
        .map(
          (e) => `
          <div class="modal-event-card tone-${e.tone}">
            <div class="modal-event-top">
              <span class="modal-event-icon">${e.icon}</span>
              <div>
                <b>${e.name}</b>
                <div class="tamil-sub">${e.ta}</div>
              </div>
              <span class="pill pill-${e.tone === 'orange' ? 'orange' : e.tone === 'gold' ? 'gold' : e.tone === 'magenta' ? 'magenta' : e.tone === 'indigo' ? 'indigo' : 'red'}">${e.importance}</span>
            </div>
            <p>${e.description}</p>
            <div class="modal-event-meta">
              <div><b>${t(lang, 'deity')}:</b> ${e.deity}</div>
              <div><b>${t(lang, 'fasting')}:</b> ${e.fasting}</div>
              <div><b>${t(lang, 'rule')}:</b> ${e.rule}</div>
              ${e.windowLabel ? `<div><b>Tithi / Star window:</b> ${e.windowLabel} (${tz})</div>` : ''}
            </div>
          </div>
        `
        )
        .join('')
    : `<p class="empty-state compact">${t(lang, 'noEvents')}</p>`;

  content.innerHTML = `
    <div class="modal-header-band">
      <div class="modal-kicker">
        <span class="selected-badge">${t(lang, 'selectedDay')}</span>
        <span>${p.location.name.toUpperCase()} · ${tz}</span>
      </div>
      <h2 class="modal-title">${p.day} ${mName} ${p.year}</h2>
      <div class="modal-subtitle">
        ${weekdayLabel} &nbsp;·&nbsp; <strong>${p.tamil.month} ${p.tamil.day}</strong> (${p.tamil.monthEnglish} ${p.tamil.day}) &nbsp;·&nbsp; ${p.tamil.tamilYearTa} (${p.tamil.tamilYearEn})
      </div>
    </div>

    <section class="modal-section">
      <h3>${t(lang, 'todaysPanchangam')}</h3>
      <div class="detail-grid">
        ${tile(
          t(lang, 'tithi'),
          p.tithi.name,
          p.tithi.tamil,
          `${formatTimeWithDay(p.tithi.start, p.dateKey, tz)} → ${formatTimeWithDay(p.tithi.end, p.dateKey, tz)}`
        )}
        ${tile(t(lang, 'paksha'), p.tithi.pakshaShort, p.tithi.pakshaTamilShort)}
        ${tile(
          t(lang, 'nakshatra'),
          `${p.nakshatra.name} (${p.nakshatra.pada})`,
          p.nakshatra.tamil,
          `${formatTimeWithDay(p.nakshatra.start, p.dateKey, tz)} → ${formatTimeWithDay(p.nakshatra.end, p.dateKey, tz)}`
        )}
        ${tile(t(lang, 'yoga'), p.yoga.name, p.yoga.tamil, `→ ${formatTimeWithDay(p.yoga.end, p.dateKey, tz)}`)}
        ${tile(t(lang, 'karana'), p.karana.name, p.karana.tamil, `→ ${formatTimeWithDay(p.karana.end, p.dateKey, tz)}`)}
        ${tile(t(lang, 'moonRashi'), p.moonRashi.short, p.moonRashi.tamil)}
        ${tile(t(lang, 'sunRashi'), p.sunRashi.short, p.sunRashi.tamil)}
        ${tile(t(lang, 'tamilMonth'), p.tamil.monthEnglish, p.tamil.month)}
        ${tile(t(lang, 'tamilDate'), String(p.tamil.day), `${lang === 'ta' ? 'மொத்த நாட்கள்' : 'of'} ${p.tamil.monthLength}`)}
      </div>
      ${transitionChips(p.tithisDay, (it) => `${lang === 'ta' ? it.tamil : it.name} →`)}
      ${transitionChips(p.nakshatrasDay, (it) => `${lang === 'ta' ? it.tamil : it.name} →`)}
    </section>

    <section class="modal-section">
      <h3>${t(lang, 'sunMoonTimings')} · ${tz}</h3>
      <div class="detail-grid cols-4">
        ${tile(t(lang, 'sunrise'), formatTime(p.sun.sunrise, tz))}
        ${tile(t(lang, 'sunset'), formatTime(p.sun.sunset, tz))}
        ${tile(t(lang, 'moonrise'), formatTime(p.sun.moonrise, tz))}
        ${tile(t(lang, 'moonset'), formatTime(p.sun.moonset, tz))}
      </div>
    </section>

    <section class="modal-section">
      <h3>${t(lang, 'importantTimings')}</h3>
      <div class="detail-grid cols-3">
        ${tile(t(lang, 'rahuKalam'), rangeStr(p.timings.rahuKalam, tz), 'Inauspicious')}
        ${tile(t(lang, 'yamagandam'), rangeStr(p.timings.yamagandam, tz), 'Inauspicious')}
        ${tile(t(lang, 'kuligai'), rangeStr(p.timings.kuligai, tz), 'Avoid new starts')}
        ${tile(t(lang, 'nallaNeram'), p.timings.nallaNeram[0] ? rangeStr(p.timings.nallaNeram[0], tz) : '—', p.timings.nallaNeram[1] ? rangeStr(p.timings.nallaNeram[1], tz) : '')}
        ${tile(t(lang, 'abhijit'), p.timings.abhijit?.start ? rangeStr(p.timings.abhijit, tz) : 'Skipped', p.timings.abhijit?.note || 'Auspicious midday')}
        ${tile(t(lang, 'pradoshaKalam'), rangeStr(p.timings.pradoshaKalam, tz), 'Evening Shiva window')}
      </div>
    </section>

    <section class="modal-section">
      <h3>${t(lang, 'festivalInfo')}</h3>
      <div class="modal-events-stack">${festivalsHtml}</div>
    </section>

    <section class="modal-section">
      <div class="accuracy-note">
        <strong>${t(lang, 'importantNotes')}:</strong>
        Ayanamsa: ${ayanObj.label} (${p.ayanamsaValue.toFixed(4)}°).
        Sankramanam rule: ${p.sankramanaRule}.
        Ekadashi tradition: ${p.ekadashiTradition}.
        Coordinates: ${p.location.lat.toFixed(4)}°, ${p.location.lon.toFixed(4)}° (${tz}).
        Timings are calculated astronomically using Don Cross's Astronomy Engine (MIT).
      </div>
    </section>

    <div class="modal-actions">
      <button type="button" data-prev>← ${t(lang, 'prevDay')}</button>
      <button type="button" data-next>${t(lang, 'nextDay')} →</button>
      <button type="button" class="primary" data-ics>${t(lang, 'addCalendar')}</button>
      <button type="button" data-print>${t(lang, 'print')}</button>
      <button type="button" data-copy>${t(lang, 'copyDetails')}</button>
    </div>
  `;

  if (!dialog.open) dialog.showModal();

  content.querySelector('[data-prev]').onclick = () => {
    const prev = parseDateKey(addDaysToKey(p.dateKey, -1));
    callbacks.onSelectDate(prev.year, prev.month0, prev.day, true);
  };
  content.querySelector('[data-next]').onclick = () => {
    const next = parseDateKey(addDaysToKey(p.dateKey, 1));
    callbacks.onSelectDate(next.year, next.month0, next.day, true);
  };
  content.querySelector('[data-ics]').onclick = () => {
    downloadTextFile(`tamil-panchangam-${p.dateKey}.ics`, buildIcsForDay(p));
  };
  content.querySelector('[data-print]').onclick = () => window.print();
  content.querySelector('[data-copy]').onclick = async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(formatCopySummary(p));
      const old = btn.textContent;
      btn.textContent = t(lang, 'copied');
      setTimeout(() => { btn.textContent = old; }, 1600);
    } catch {
      btn.textContent = 'Copy unavailable';
    }
  };
}

export function openFestivalModal(event, state, dialog, content, callbacks) {
  const lang = state.language;
  content.innerHTML = `
    <div class="modal-header-band">
      <div class="modal-kicker">
        <span class="selected-badge">${event.importance}</span>
        <span>${event.category.toUpperCase()}</span>
      </div>
      <h2 class="modal-title">${event.icon} ${event.name}</h2>
      <div class="modal-subtitle">${event.ta} · ${event.dateKey}</div>
    </div>
    <section class="modal-section">
      <p class="modal-desc">${event.description}</p>
      <div class="detail-grid cols-2 mt-14">
        <div class="detail-tile"><span>${t(lang, 'deity')}</span><b>${event.deity}</b></div>
        <div class="detail-tile"><span>${t(lang, 'date')}</span><b>${event.dateKey}</b></div>
        <div class="detail-tile"><span>${t(lang, 'fasting')}</span><b>${event.fasting}</b></div>
        <div class="detail-tile"><span>${t(lang, 'rule')}</span><b>${event.rule}</b></div>
      </div>
      ${event.windowLabel ? `<div class="accuracy-note mt-14"><strong>Exact astronomical window (${state.location.timezone}):</strong> ${event.windowLabel}</div>` : ''}
    </section>
    <div class="modal-actions">
      <button type="button" class="primary" data-open-day>${t(lang, 'fullDetails')} (${event.dateKey})</button>
      <button type="button" data-close-festival>${t(lang, 'close')}</button>
    </div>
  `;
  if (!dialog.open) dialog.showModal();
  content.querySelector('[data-open-day]').onclick = () => {
    dialog.close();
    callbacks.onSelectDate(event.year, event.month0, event.day, true);
  };
  content.querySelector('[data-close-festival]').onclick = () => dialog.close();
}
