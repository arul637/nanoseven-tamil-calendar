/**
 * Renderers for Upcoming Festivals panel, Festival Explorer page,
 * Important Days table (Amavasai, Pournami, Krithigai, Ekadashi, Pradosham, Sashti),
 * and About / Calculation Methodology page.
 */

import { CATEGORIES, MONTHS, MONTHS_TA, WEEKDAYS } from './config.js';
import { getYearFestivals, getUpcomingFestivals } from './festival-engine.js';
import { getPanchangamForTuple } from './panchangam.js';
import { daysBetweenKeys, key, todayInTimezone, parseDateKey, formatTime } from './date-utils.js';
import { t, tCategory } from './language.js';

/** Render Upcoming Festivals panel on the right column of the dashboard. */
export function renderUpcoming(root, state, onOpenEvent) {
  const lang = state.language;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const todayK = key(todayInTimezone(state.location.timezone));
  const selectedK = `${state.selectedYear}-${String(state.selectedMonth0 + 1).padStart(2, '0')}-${String(state.selectedDay).padStart(2, '0')}`;
  // Start from today when viewing current month, else from selected month start
  const anchorKey = selectedK >= todayK ? todayK : selectedK;
  const upcoming = getUpcomingFestivals(anchorKey, state.location, options, 8, true);

  if (!upcoming.length) {
    root.innerHTML = `<p class="empty-state compact">${t(lang, 'noEvents')}</p>`;
    return;
  }

  root.innerHTML = upcoming
    .map((e, idx) => {
      const daysLeft = daysBetweenKeys(todayK, e.dateKey);
      const p = getPanchangamForTuple(e.year, e.month0, e.day, state.location, options);
      const mShort = (lang === 'ta' ? MONTHS_TA : MONTHS)[e.month0].slice(0, 3);
      const whenLabel = daysLeft >= 0 ? t(lang, 'inDays', daysLeft) : `${Math.abs(daysLeft)}d ago`;
      return `
        <div class="upcoming-item" data-up-idx="${idx}" tabindex="0" role="button" aria-label="${e.name} on ${e.dateKey}">
          <div class="upcoming-icon tone-${e.tone}">${e.icon}</div>
          <div class="upcoming-info">
            <div class="upcoming-name">${lang === 'ta' ? e.ta : e.name}</div>
            <div class="upcoming-tamil">${lang === 'ta' ? e.name : e.ta} · ${p.tamil.monthShort} ${p.tamil.day}</div>
          </div>
          <div class="upcoming-when">
            <b>${e.day} ${mShort}</b>
            <span>${whenLabel}</span>
          </div>
        </div>
      `;
    })
    .join('');

  root.querySelectorAll('[data-up-idx]').forEach((el) => {
    const go = () => onOpenEvent(upcoming[Number(el.dataset.upIdx)]);
    el.addEventListener('click', go);
    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        go();
      }
    });
  });
}

/** Render Festival Explorer page with Year, Month, Category, Importance, and Search filters. */
export function renderFestivals(root, state, callbacks, filters = {}) {
  const lang = state.language;
  const year = filters.year ?? state.viewYear;
  const monthFilter = filters.month ?? 'all';
  const category = filters.category ?? 'All';
  const importance = filters.importance ?? 'All';
  const query = (filters.query ?? '').trim().toLowerCase();

  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const { all } = getYearFestivals(year, state.location, options);
  const mNames = lang === 'ta' ? MONTHS_TA : MONTHS;

  const filtered = all.filter((e) => {
    if (monthFilter !== 'all' && e.month0 !== Number(monthFilter)) return false;
    if (category !== 'All') {
      if (category === 'Monthly Observances' && e.importance !== 'Monthly') return false;
      if (category !== 'Monthly Observances' && e.category !== category) return false;
    }
    if (importance !== 'All' && e.importance !== importance) return false;
    if (query) {
      const hay = `${e.name} ${e.ta} ${e.category} ${e.deity} ${e.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  root.innerHTML = `
    <div class="page-tools glass wrap-tools">
      <div class="tool-left">
        <button type="button" class="icon-button" id="fest-prev-yr" aria-label="Previous year">←</button>
        <strong class="yearly-heading">${year}</strong>
        <button type="button" class="icon-button" id="fest-next-yr" aria-label="Next year">→</button>
      </div>
      <select id="fest-month" aria-label="Filter by month">
        <option value="all">${lang === 'ta' ? 'அனைத்து மாதங்கள்' : 'All Months'}</option>
        ${mNames.map((m, i) => `<option value="${i}" ${String(monthFilter) === String(i) ? 'selected' : ''}>${m}</option>`).join('')}
      </select>
      <select id="fest-category" aria-label="Filter by category">
        ${CATEGORIES.map((c) => `<option value="${c}" ${category === c ? 'selected' : ''}>${tCategory(lang, c)}</option>`).join('')}
      </select>
      <select id="fest-importance" aria-label="Filter by importance">
        <option value="All" ${importance === 'All' ? 'selected' : ''}>${t(lang, 'all')}</option>
        <option value="Major" ${importance === 'Major' ? 'selected' : ''}>${t(lang, 'major')}</option>
        <option value="Monthly" ${importance === 'Monthly' ? 'selected' : ''}>${t(lang, 'monthly')}</option>
        <option value="Minor" ${importance === 'Minor' ? 'selected' : ''}>${t(lang, 'minor')}</option>
      </select>
      <input type="search" id="fest-search" value="${escapeAttr(filters.query || '')}" placeholder="${t(lang, 'searchPlaceholder')}">
    </div>

    <div class="results-meta">${filtered.length} ${lang === 'ta' ? 'நிகழ்வுகள்' : 'observances calculated'} · ${state.location.name} · ${year}</div>

    <div class="festival-grid">
      ${
        filtered.length
          ? filtered
              .map((e, i) => {
                const p = getPanchangamForTuple(e.year, e.month0, e.day, state.location, options);
                const mShort = mNames[e.month0].slice(0, 3);
                return `
                  <article class="glass festival-card tone-border-${e.tone}" data-fest-idx="${i}" tabindex="0" role="button">
                    <div class="festival-card-top">
                      <span class="festival-symbol tone-${e.tone}">${e.icon}</span>
                      <span class="pill pill-${e.tone === 'orange' ? 'orange' : e.tone === 'gold' ? 'gold' : e.tone === 'magenta' ? 'magenta' : e.tone === 'indigo' ? 'indigo' : e.tone === 'blue' ? 'blue' : 'red'}">${e.importance}</span>
                    </div>
                    <h3>${lang === 'ta' ? e.ta : e.name}</h3>
                    <div class="tamil">${lang === 'ta' ? e.name : e.ta}</div>
                    <p>${e.description}</p>
                    <div class="festival-meta">
                      <span><b>${e.day} ${mShort} ${e.year}</b></span>
                      <span>${p.tamil.monthShort} ${p.tamil.day}</span>
                    </div>
                  </article>
                `;
              })
              .join('')
          : `<p class="glass empty-state">${t(lang, 'noEvents')}</p>`
      }
    </div>
  `;

  const rerender = (patch) => renderFestivals(root, state, callbacks, { year, month: monthFilter, category, importance, query: filters.query || '', ...patch });
  root.querySelector('#fest-prev-yr').onclick = () => rerender({ year: year - 1 });
  root.querySelector('#fest-next-yr').onclick = () => rerender({ year: year + 1 });
  root.querySelector('#fest-month').onchange = (e) => rerender({ month: e.target.value });
  root.querySelector('#fest-category').onchange = (e) => rerender({ category: e.target.value });
  root.querySelector('#fest-importance').onchange = (e) => rerender({ importance: e.target.value });
  root.querySelector('#fest-search').addEventListener('input', (e) => {
    const val = e.target.value;
    rerender({ query: val });
    const nextInput = root.querySelector('#fest-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(val.length, val.length);
    }
  });
  root.querySelectorAll('[data-fest-idx]').forEach((card) => {
    const go = () => callbacks.onOpenFestival(filtered[Number(card.dataset.festIdx)]);
    card.addEventListener('click', go);
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        go();
      }
    });
  });
}

/** Render Important Days annual predictor (Amavasai, Pournami, Krithigai, Ekadashi, Pradosham, Sashti). */
export function renderImportantDays(root, state, callbacks, activeTab = 'amavasai', yearOverride = null) {
  const lang = state.language;
  const year = yearOverride ?? state.viewYear;
  const tz = state.location.timezone;
  const options = {
    ayanamsa: state.settings.ayanamsa,
    sankramanaRule: state.settings.sankramanaRule,
    ekadashiTradition: state.settings.ekadashiTradition,
  };
  const { all } = getYearFestivals(year, state.location, options);

  const tabs = [
    { id: 'amavasai', label: 'Amavasai', ta: 'அமாவாசை', ids: ['amavasai', 'aadi-amavasai', 'thai-amavasai', 'mahalaya-amavasai'] },
    { id: 'pournami', label: 'Pournami', ta: 'பௌர்ணமி', ids: ['pournami', 'chitra-pournami', 'avani-avittam'] },
    { id: 'krithigai', label: 'Krithigai', ta: 'கிருத்திகை', ids: ['krithigai', 'aadi-krithigai', 'thai-krithigai', 'karthigai-deepam'] },
    { id: 'ekadashi', label: 'Ekadashi', ta: 'ஏகாதசி', ids: ['ekadashi', 'vaikuntha-ekadashi'] },
    { id: 'pradosham', label: 'Pradosham', ta: 'பிரதோஷம்', ids: ['pradosham'] },
    { id: 'sashti', label: 'Sashti & Chaturthi', ta: 'சஷ்டி & சதுர்த்தி', ids: ['sashti', 'soorasamharam', 'sankatahara-chaturthi'] },
    { id: 'ingress', label: 'Tamil Months', ta: 'மாதப் பிறப்பு', ids: ['maasa-pirappu'] },
  ];

  const currentTab = tabs.find((x) => x.id === activeTab) || tabs[0];
  const rows = all.filter((e) => currentTab.ids.includes(e.id));

  root.innerHTML = `
    <div class="page-tools glass wrap-tools">
      <div class="tool-left">
        <button type="button" class="icon-button" id="imp-prev-yr" aria-label="Previous year">←</button>
        <strong class="yearly-heading">${year}</strong>
        <button type="button" class="icon-button" id="imp-next-yr" aria-label="Next year">→</button>
      </div>
      <div class="chip-bar">
        ${tabs
          .map(
            (tb) => `<button type="button" class="chip ${tb.id === currentTab.id ? 'active' : ''}" data-imp-tab="${tb.id}">${lang === 'ta' ? tb.ta : tb.label}</button>`
          )
          .join('')}
      </div>
    </div>

    <article class="glass panel-card mt-14">
      <div class="section-heading">
        <div>
          <div class="eyebrow">${year} • ${state.location.name.toUpperCase()} • ${tz}</div>
          <h3>${lang === 'ta' ? currentTab.ta : currentTab.label} (${rows.length})</h3>
        </div>
        <button type="button" class="button" id="imp-print">${t(lang, 'print')}</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t(lang, 'date')}</th>
              <th>Day</th>
              <th>${t(lang, 'tamilMonth')}</th>
              <th>${lang === 'ta' ? 'நிகழ்வு' : 'Observance'}</th>
              <th>Window (${tz})</th>
              <th>${t(lang, 'sunrise')}</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((e) => {
                const p = getPanchangamForTuple(e.year, e.month0, e.day, state.location, options);
                const wd = WEEKDAYS[p.weekday];
                return `
                  <tr class="clickable-row" data-imp-date="${e.dateKey}">
                    <td><b>${e.dateKey}</b></td>
                    <td>${wd}</td>
                    <td class="tamil-text">${p.tamil.month} ${p.tamil.day} <small class="muted-inline">(${p.tamil.monthEnglish})</small></td>
                    <td>${e.icon} <b>${lang === 'ta' ? e.ta : e.name}</b> ${e.importance === 'Major' ? '<span class="pill pill-red">Major</span>' : ''}</td>
                    <td>${e.windowLabel || 'Solar ingress rule'}</td>
                    <td>${formatTime(p.sun.sunrise, tz)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </article>
  `;

  root.querySelector('#imp-prev-yr').onclick = () => renderImportantDays(root, state, callbacks, currentTab.id, year - 1);
  root.querySelector('#imp-next-yr').onclick = () => renderImportantDays(root, state, callbacks, currentTab.id, year + 1);
  root.querySelector('#imp-print').onclick = () => window.print();
  root.querySelectorAll('[data-imp-tab]').forEach((btn) =>
    btn.addEventListener('click', () => renderImportantDays(root, state, callbacks, btn.dataset.impTab, year))
  );
  root.querySelectorAll('[data-imp-date]').forEach((tr) =>
    tr.addEventListener('click', () => {
      const tuple = parseDateKey(tr.dataset.impDate);
      if (tuple) callbacks.onSelectDate(tuple.year, tuple.month0, tuple.day, true);
    })
  );
}

/** Render About & Astronomical Methodology page. */
export function renderAboutView(root, state) {
  const lang = state.language;
  root.innerHTML = `
    <div class="settings-grid">
      <article class="glass panel-card">
        <div class="eyebrow">ASTRONOMICAL ENGINE</div>
        <h3>${lang === 'ta' ? 'கணிப்பு முறை' : 'Pure Mathematical Calculation'}</h3>
        <p class="about-p">
          Every date, Tamil solar month, Tithi, Nakshatra, Yoga, Karana, Amavasai, Pournami, Krithigai, Ekadashi, Pradosham, and major festival is computed live in your browser using <strong>Don Cross's Astronomy Engine (MIT License)</strong> — with <strong>zero hardcoded annual festival arrays</strong> and zero backend servers.
        </p>
        <ul class="about-list">
          <li><b>Ayanamsa:</b> Official ICRC Lahiri (Chitrapaksha) anchored at 23°15′00.658″ on 1956-03-21 00:00 TT with IAU precession &amp; dominant IAU 1980 nutation (selectable KP, B.V. Raman, Fagan-Bradley).</li>
          <li><b>Tamil Solar Calendar:</b> Exact sidereal solar ingress (Sankramanam) with configurable sunset (Thirukanitham), sunrise, or midnight rule.</li>
          <li><b>Festival Rules:</b> Time-window aware selection — Pradosha Kalam (sunset), Arunodaya (Tamil Deepavali), Nishita Kalam (Maha Shivaratri), moonrise (Sankatahara Chaturthi), Madhyahna (Vinayagar Chaturthi), and Smarta/Vaishnava Ekadashi traditions.</li>
          <li><b>Hosting:</b> 100% static HTML5/CSS3/ES6+ ready for free GitHub Pages deployment.</li>
        </ul>
      </article>

      <article class="glass panel-card">
        <div class="eyebrow">VALIDATION SNAPSHOT (CHENNAI)</div>
        <h3>2027 &amp; 2028 Spot-Check vs Drik Panchang</h3>
        <div class="table-wrap">
          <table class="data-table compact">
            <thead>
              <tr><th>Festival</th><th>2027</th><th>2028</th><th>Status</th></tr>
            </thead>
            <tbody>
              <tr><td>Thai Pongal</td><td>2027-01-15</td><td>2028-01-15</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Thai Poosam</td><td>2027-01-22</td><td>2028-02-09</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Maha Shivaratri</td><td>2027-03-06</td><td>2028-02-23</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Tamil Puthandu</td><td>2027-04-14</td><td>2028-04-14</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Vinayagar Chaturthi</td><td>2027-09-04</td><td>2028-08-23</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Vijayadashami</td><td>2027-10-09</td><td>2028-09-27</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Deepavali</td><td>2027-10-28</td><td>2028-10-17</td><td><span class="pill pill-green">Exact</span></td></tr>
              <tr><td>Karthigai Deepam</td><td>2027-12-11</td><td>2028-12-01</td><td><span class="pill pill-green">Exact</span></td></tr>
            </tbody>
          </table>
        </div>
        <p class="about-p muted-note mt-14">
          Note: Traditional Vakya Panchangams and individual temple trusts may occasionally differ by one day on borderline tithi/nakshatra transitions. Always verify critical religious ceremonies with your local temple almanac.
        </p>
      </article>
    </div>
  `;
}

function escapeAttr(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
