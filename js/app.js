/**
 * Tamil Panchangam — Main Application Controller (ES6 Module).
 * Coordinates state, localStorage persistence, filters, views, modals,
 * language switching, theme toggling, keyboard navigation, and exports.
 */

import { MONTHS, MONTHS_TA, WEEKDAYS_LONG } from './config.js';
import {
  readSettings,
  saveSettings,
  resetSettings,
  clearCalculationCaches,
} from './storage.js';
import {
  parseDateKey,
  todayInTimezone,
  formatTime,
  dateKey,
} from './date-utils.js';
import { resolveLocation, parseCoordinates } from './location.js';
import { t, setLanguage } from './language.js';
import { applyTheme, renderSettingsView } from './settings.js';
import { mountNavigation, setDrawerOpen } from './navigation.js';
import { populateFilterOptions, syncFilterValues, bindFilterEvents } from './filters.js';
import { renderCalendar } from './calendar.js';
import { renderYearlyCalendar, renderDailyView } from './calendar-renderer.js';
import {
  renderUpcoming,
  renderFestivals,
  renderImportantDays,
  renderAboutView,
} from './festival-renderer.js';
import {
  openDayModal,
  openFestivalModal,
  buildIcsForYear,
  downloadTextFile,
  formatCopySummary,
} from './modal.js';
import { getPanchangamForTuple } from './panchangam.js';
import { clearTamilCalendarCache } from './tamil-calendar.js';

function initApp() {
  const settings = readSettings();
  const location = resolveLocation(settings.locationName, settings.customLocation);
  const today = todayInTimezone(location.timezone);

  const initialYear = settings.selectedYear ?? today.getFullYear();
  const initialMonth0 = settings.selectedMonth ?? today.getMonth();

  const state = {
    page: resolveInitialPage(),
    language: settings.language === 'ta' ? 'ta' : 'en',
    settings,
    location,
    viewYear: initialYear,
    viewMonth0: initialMonth0,
    selectedYear: today.getFullYear(),
    selectedMonth0: today.getMonth(),
    selectedDay: today.getDate(),
  };

  // DOM references
  const els = {
    titleApp: document.getElementById('app-title'),
    subApp: document.getElementById('app-subtitle'),
    menuLabel: document.getElementById('menu-label'),
    menuToggle: document.getElementById('menu-toggle'),
    sidebar: document.getElementById('sidebar'),
    sidebarClose: document.getElementById('sidebar-close'),
    scrim: document.getElementById('scrim'),
    nav: document.getElementById('primary-nav'),
    langToggle: document.getElementById('language-toggle'),
    themeToggle: document.getElementById('theme-toggle'),
    cityBadge: document.getElementById('city-badge'),
    todayBtn: document.getElementById('today-button'),
    todayBtnText: document.getElementById('today-btn-text'),
    pageEyebrow: document.getElementById('page-eyebrow'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    filterBar: document.getElementById('filter-bar'),
    filterYear: document.getElementById('year-select'),
    filterMonth: document.getElementById('month-select'),
    filterDate: document.getElementById('date-select'),
    filterLocation: document.getElementById('location-select'),
    filterCoords: document.getElementById('coordinates'),
    applyCoords: document.getElementById('apply-coordinates'),
    customYearInput: document.getElementById('custom-year-input'),
    jumpYearBtn: document.getElementById('jump-year-btn'),
    dashboardView: document.getElementById('dashboard-view'),
    secondaryView: document.getElementById('secondary-view'),
    upcomingPanel: document.getElementById('upcoming-panel'),
    upcomingList: document.getElementById('upcoming-list'),
    upcomingEyebrow: document.getElementById('upcoming-eyebrow'),
    upcomingTitle: document.getElementById('upcoming-title'),
    viewAllFestivals: document.getElementById('view-all-festivals'),
    calendarTitle: document.getElementById('calendar-title'),
    tamilMonthLabel: document.getElementById('tamil-month-label'),
    weekdayRow: document.getElementById('weekday-row'),
    calendarGrid: document.getElementById('calendar-grid'),
    prevMonthBtn: document.getElementById('prev-month'),
    nextMonthBtn: document.getElementById('next-month'),
    glanceCard: document.getElementById('daily-glance'),
    glanceDate: document.getElementById('glance-date'),
    glanceStats: document.getElementById('glance-stats'),
    glanceEvent: document.getElementById('glance-event'),
    openDailyBtn: document.getElementById('open-daily'),
    dayModal: document.getElementById('day-modal'),
    modalClose: document.getElementById('modal-close'),
    modalContent: document.getElementById('modal-content'),
    festModal: document.getElementById('festival-modal'),
    festModalClose: document.getElementById('festival-modal-close'),
    festModalContent: document.getElementById('festival-modal-content'),
    toast: document.getElementById('toast'),
    footerNote: document.getElementById('footer-note'),
    legendContainer: document.getElementById('calendar-legend'),
  };

  function showToast(msg, isError = false) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.toggle('error', isError);
    els.toast.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => els.toast.classList.remove('show'), 2600);
  }

  function resolveInitialPage() {
    const hash = (location.hash || '').replace('#', '').trim();
    const valid = ['dashboard', 'calendar', 'festivals', 'yearly', 'daily', 'important', 'settings', 'about'];
    return valid.includes(hash) ? hash : 'dashboard';
  }

  function calcOptions() {
    return {
      ayanamsa: state.settings.ayanamsa,
      sankramanaRule: state.settings.sankramanaRule,
      ekadashiTradition: state.settings.ekadashiTradition,
    };
  }

  function updateStaticLabels() {
    const lang = state.language;
    setLanguage(lang);
    applyTheme(state.settings.theme);

    if (els.titleApp) els.titleApp.textContent = t(lang, 'appTitle');
    if (els.subApp) els.subApp.textContent = t(lang, 'appSubtitle');
    if (els.menuLabel) els.menuLabel.textContent = t(lang, 'menu');
    if (els.langToggle) els.langToggle.textContent = lang === 'en' ? 'தமிழ்' : 'English';
    if (els.themeToggle) els.themeToggle.textContent = state.settings.theme === 'dark' ? '☼' : '☾';
    if (els.cityBadge) els.cityBadge.textContent = lang === 'ta' ? (state.location.tamilName || state.location.name) : state.location.name;
    if (els.todayBtnText) els.todayBtnText.textContent = t(lang, 'today');
    if (els.upcomingEyebrow) els.upcomingEyebrow.textContent = t(lang, 'markMoment');
    if (els.upcomingTitle) els.upcomingTitle.textContent = t(lang, 'comingUp');
    if (els.viewAllFestivals) els.viewAllFestivals.textContent = `${t(lang, 'viewAll')} ↗`;
    if (els.openDailyBtn) els.openDailyBtn.textContent = `${t(lang, 'fullDetails')} ↗`;
    if (els.footerNote) els.footerNote.textContent = t(lang, 'footerNote');

    if (els.legendContainer) {
      els.legendContainer.innerHTML = `
        <span><i class="dot dot-today"></i>${t(lang, 'legendToday')}</span>
        <span><i class="dot dot-festival"></i>${t(lang, 'legendMajor')}</span>
        <span><i class="dot dot-ekadashi"></i>${t(lang, 'legendEkadashi')}</span>
        <span><i class="dot dot-moon"></i>${t(lang, 'legendMoon')}</span>
        <span><i class="dot dot-krithigai"></i>${t(lang, 'legendKrithigai')}</span>
      `;
    }

    const filterLabels = els.filterBar?.querySelectorAll('[data-i18n]');
    filterLabels?.forEach((el) => {
      el.textContent = t(lang, el.dataset.i18n);
    });
  }

  function updatePageHeading() {
    const lang = state.language;
    const map = {
      dashboard: ['Dashboard', 'dashboardSub'],
      calendar: ['Calendar', 'calendarSub'],
      festivals: ['Festivals', 'festivalsSub'],
      yearly: ['Yearly Calendar', 'yearlySub'],
      daily: ['Daily Panchangam', 'dailySub'],
      important: ['Important Days', 'importantSub'],
      settings: ['Settings', 'settingsSub'],
      about: ['About', 'aboutSub'],
    };
    const [titleKey, subKey] = map[state.page] || map.dashboard;
    els.pageTitle.textContent = t(lang, titleKey);
    els.pageSubtitle.textContent = t(lang, subKey);
    const tToday = todayInTimezone(state.location.timezone);
    const mShort = (lang === 'ta' ? MONTHS_TA : MONTHS)[tToday.getMonth()];
    els.pageEyebrow.textContent = `${state.location.name.toUpperCase()} • ${tToday.getDate()} ${mShort} ${tToday.getFullYear()}`;
  }

  function renderGlance() {
    const lang = state.language;
    const p = getPanchangamForTuple(state.selectedYear, state.selectedMonth0, state.selectedDay, state.location, calcOptions());
    const tz = state.location.timezone;
    const mName = (lang === 'ta' ? MONTHS_TA : MONTHS)[p.month0];
    els.glanceDate.textContent = `${p.day} ${mName} ${p.year} · ${lang === 'ta' ? p.tamil.month : p.tamil.monthEnglish} ${p.tamil.day}`;
    els.glanceStats.innerHTML = `
      <div class="glance-stat"><span>${t(lang, 'tithi')}</span><b>${lang === 'ta' ? p.tithi.tamil : p.tithi.name}</b></div>
      <div class="glance-stat"><span>${t(lang, 'nakshatra')}</span><b>${lang === 'ta' ? p.nakshatra.tamil : p.nakshatra.name}</b></div>
      <div class="glance-stat"><span>${t(lang, 'sunrise')}</span><b>${formatTime(p.sun.sunrise, tz)}</b></div>
      <div class="glance-stat"><span>${t(lang, 'rahuKalam')}</span><b>${p.timings.rahuKalam ? formatTime(p.timings.rahuKalam.start, tz) : '—'}</b></div>
    `;
    if (p.events.length) {
      els.glanceEvent.innerHTML = p.events
        .map((e) => `<span class="glance-pill tone-${e.tone}">${e.icon} ${lang === 'ta' ? e.ta : e.name}</span>`)
        .join('');
    } else {
      els.glanceEvent.innerHTML = `<span class="muted-inline">${WEEKDAYS_LONG[p.weekday]} · ${p.tamil.tamilYearEn}</span>`;
    }
  }

  function renderCurrentView() {
    updateStaticLabels();
    updatePageHeading();
    mountNavigation(els.nav, state.page, navigateTo, state.language);
    syncFilterValues(
      {
        year: els.filterYear,
        month: els.filterMonth,
        date: els.filterDate,
        location: els.filterLocation,
        coordinates: els.filterCoords,
      },
      state
    );

    const isDashOrCal = state.page === 'dashboard' || state.page === 'calendar';
    els.dashboardView.classList.toggle('hidden', !isDashOrCal);
    els.secondaryView.classList.toggle('hidden', isDashOrCal);
    els.filterBar.classList.toggle('hidden', state.page === 'settings' || state.page === 'about');

    // In Calendar-only mode, widen calendar by hiding upcoming sidebar
    els.upcomingPanel.classList.toggle('hidden', state.page === 'calendar');
    els.dashboardView.classList.toggle('calendar-only', state.page === 'calendar');

    if (isDashOrCal) {
      renderCalendar(
        state,
        {
          title: els.calendarTitle,
          monthLabel: els.tamilMonthLabel,
          weekdays: els.weekdayRow,
          grid: els.calendarGrid,
        },
        { onSelectDate: selectDate }
      );
      renderGlance();
      if (state.page === 'dashboard') {
        renderUpcoming(els.upcomingList, state, (evt) => openFest(evt));
      }
      return;
    }

    if (state.page === 'festivals') {
      renderFestivals(els.secondaryView, state, { onOpenFestival: openFest });
    } else if (state.page === 'yearly') {
      renderYearlyCalendar(els.secondaryView, state, {
        onYearChange: (y) => {
          state.viewYear = Math.max(1950, Math.min(2100, y));
          saveSettings({ selectedYear: state.viewYear });
          renderCurrentView();
        },
        onOpenMonth: (y, m) => {
          state.viewYear = y;
          state.viewMonth0 = m;
          saveSettings({ selectedYear: y, selectedMonth: m });
          navigateTo('dashboard');
        },
        onSelectDate: selectDate,
        onExportYearIcs: (y, evs) => {
          downloadTextFile(`tamil-panchangam-festivals-${y}.ics`, buildIcsForYear(y, evs));
          showToast(`Exported ${evs.length} festivals for ${y}`);
        },
      });
    } else if (state.page === 'daily') {
      renderDailyView(els.secondaryView, state, {
        onSelectDate: selectDate,
        onCopyPanchangam: async (p, btn) => {
          try {
            await navigator.clipboard.writeText(formatCopySummary(p));
            const old = btn.textContent;
            btn.textContent = t(state.language, 'copied');
            setTimeout(() => { btn.textContent = old; }, 1600);
          } catch {
            showToast('Clipboard copy unavailable', true);
          }
        },
      });
    } else if (state.page === 'important') {
      renderImportantDays(els.secondaryView, state, { onSelectDate: selectDate });
    } else if (state.page === 'settings') {
      renderSettingsView(els.secondaryView, state, {
        updateSettings: (patch) => {
          state.settings = saveSettings(patch);
          clearCalculationCaches();
          clearTamilCalendarCache();
          showToast(state.language === 'ta' ? 'அமைப்புகள் சேமிக்கப்பட்டன' : 'Calculation settings updated');
          renderCurrentView();
        },
        applyCustomLocation: applyCoordinates,
        setTheme: (theme) => {
          state.settings = saveSettings({ theme });
          renderCurrentView();
        },
        setLanguage: (lang) => {
          state.language = lang;
          state.settings = saveSettings({ language: lang });
          populateFilterOptions(filterEls(), state);
          renderCurrentView();
        },
        clearCache: () => {
          clearCalculationCaches();
          clearTamilCalendarCache();
          showToast('Calculation cache cleared');
          renderCurrentView();
        },
        resetAll: () => {
          state.settings = resetSettings();
          clearCalculationCaches();
          clearTamilCalendarCache();
          state.language = 'en';
          state.location = resolveLocation('Chennai', null);
          const td = todayInTimezone(state.location.timezone);
          state.viewYear = td.getFullYear();
          state.viewMonth0 = td.getMonth();
          state.selectedYear = td.getFullYear();
          state.selectedMonth0 = td.getMonth();
          state.selectedDay = td.getDate();
          populateFilterOptions(filterEls(), state);
          showToast('Defaults restored');
          renderCurrentView();
        },
      });
    } else if (state.page === 'about') {
      renderAboutView(els.secondaryView, state);
    }
  }

  function filterEls() {
    return {
      year: els.filterYear,
      month: els.filterMonth,
      date: els.filterDate,
      location: els.filterLocation,
      coordinates: els.filterCoords,
      applyCoordinates: els.applyCoords,
      customYearInput: els.customYearInput,
      jumpYearBtn: els.jumpYearBtn,
    };
  }

  function navigateTo(page) {
    state.page = page;
    window.location.hash = `#${page}`;
    setDrawerOpen(false, els.sidebar, els.scrim, els.menuToggle);
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectDate(y, m0, d, openModalFlag = false) {
    state.selectedYear = y;
    state.selectedMonth0 = m0;
    state.selectedDay = d;
    if (y !== state.viewYear || m0 !== state.viewMonth0) {
      state.viewYear = y;
      state.viewMonth0 = m0;
      saveSettings({ selectedYear: y, selectedMonth: m0 });
    }
    renderCurrentView();
    if (openModalFlag) {
      openDayModal(y, m0, d, state, els.dayModal, els.modalContent, { onSelectDate: selectDate });
    }
  }

  function openFest(event) {
    openFestivalModal(event, state, els.festModal, els.festModalContent, { onSelectDate: selectDate });
  }

  function applyCoordinates(coordStr, timezone = state.location.timezone, customName = 'Custom Location') {
    try {
      const custom = parseCoordinates(coordStr, timezone, customName);
      state.location = custom;
      state.settings = saveSettings({ locationName: 'Custom', customLocation: custom });
      populateFilterOptions(filterEls(), state);
      showToast(`Location set to ${custom.name} (${custom.lat}, ${custom.lon})`);
      renderCurrentView();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // Wire global header, sidebar & modal controls
  populateFilterOptions(filterEls(), state);

  bindFilterEvents(filterEls(), {
    onMonthYearChange: (y, m0) => {
      state.viewYear = y;
      state.viewMonth0 = m0;
      saveSettings({ selectedYear: y, selectedMonth: m0 });
      renderCurrentView();
    },
    onDatePick: (dk) => {
      const tuple = parseDateKey(dk);
      if (tuple) selectDate(tuple.year, tuple.month0, tuple.day, true);
    },
    onLocationChange: (name) => {
      if (name === 'Custom') {
        state.location = resolveLocation('Custom', state.settings.customLocation);
      } else {
        state.location = resolveLocation(name, null);
        state.settings = saveSettings({ locationName: name });
      }
      populateFilterOptions(filterEls(), state);
      showToast(`Switched to ${state.location.name}`);
      renderCurrentView();
    },
    onCoordinatesApply: (val) => applyCoordinates(val),
  });

  els.prevMonthBtn.addEventListener('click', () => {
    let m = state.viewMonth0 - 1;
    let y = state.viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
    state.viewYear = Math.max(1950, y);
    state.viewMonth0 = m;
    saveSettings({ selectedYear: state.viewYear, selectedMonth: m });
    renderCurrentView();
  });

  els.nextMonthBtn.addEventListener('click', () => {
    let m = state.viewMonth0 + 1;
    let y = state.viewYear;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    state.viewYear = Math.min(2100, y);
    state.viewMonth0 = m;
    saveSettings({ selectedYear: state.viewYear, selectedMonth: m });
    renderCurrentView();
  });

  els.todayBtn.addEventListener('click', () => {
    const td = todayInTimezone(state.location.timezone);
    state.viewYear = td.getFullYear();
    state.viewMonth0 = td.getMonth();
    state.selectedYear = td.getFullYear();
    state.selectedMonth0 = td.getMonth();
    state.selectedDay = td.getDate();
    saveSettings({ selectedYear: state.viewYear, selectedMonth: state.viewMonth0 });
    if (state.page === 'settings' || state.page === 'about') state.page = 'dashboard';
    renderCurrentView();
  });

  els.openDailyBtn.addEventListener('click', () => {
    openDayModal(state.selectedYear, state.selectedMonth0, state.selectedDay, state, els.dayModal, els.modalContent, {
      onSelectDate: selectDate,
    });
  });

  els.viewAllFestivals.addEventListener('click', () => navigateTo('festivals'));

  els.langToggle.addEventListener('click', () => {
    state.language = state.language === 'en' ? 'ta' : 'en';
    state.settings = saveSettings({ language: state.language });
    populateFilterOptions(filterEls(), state);
    renderCurrentView();
  });

  els.themeToggle.addEventListener('click', () => {
    const next = state.settings.theme === 'dark' ? 'light' : 'dark';
    state.settings = saveSettings({ theme: next });
    renderCurrentView();
  });

  // Mobile drawer controls
  els.menuToggle.addEventListener('click', () => {
    const open = !els.sidebar.classList.contains('open');
    setDrawerOpen(open, els.sidebar, els.scrim, els.menuToggle);
  });
  els.sidebarClose.addEventListener('click', () => setDrawerOpen(false, els.sidebar, els.scrim, els.menuToggle));
  els.scrim.addEventListener('click', () => setDrawerOpen(false, els.sidebar, els.scrim, els.menuToggle));

  // Modal close & backdrop click
  els.modalClose.addEventListener('click', () => els.dayModal.close());
  els.festModalClose.addEventListener('click', () => els.festModal.close());
  [els.dayModal, els.festModal].forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Hash navigation & keyboard shortcuts
  window.addEventListener('hashchange', () => {
    const next = resolveInitialPage();
    if (next !== state.page) {
      state.page = next;
      renderCurrentView();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (els.sidebar.classList.contains('open')) {
        setDrawerOpen(false, els.sidebar, els.scrim, els.menuToggle);
      }
    }
  });

  // Initial render
  renderCurrentView();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
