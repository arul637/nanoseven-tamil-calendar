/**
 * Theme, language, and settings view renderer.
 */

import { AYANAMSA_OPTIONS } from './astronomy.js';
import { TIMEZONES } from './config.js';
import { t } from './language.js';

export function applyTheme(theme) {
  const isLight = theme === 'light';
  document.body.classList.toggle('light', isLight);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isLight ? '#edeaf6' : '#120f26');
}

export function renderSettingsView(root, state, actions) {
  const lang = state.language;
  const s = state.settings;
  root.innerHTML = `
    <div class="settings-grid">
      <article class="glass panel-card">
        <div class="eyebrow">${lang === 'ta' ? 'கணிப்பு இயந்திரம்' : 'CALCULATION ENGINE'}</div>
        <h3>${lang === 'ta' ? 'அயனாம்சம் & கால விதிகள்' : 'Ayanamsa & Calendar Rules'}</h3>
        <div class="form-stack">
          <label class="field-label">
            <span>${lang === 'ta' ? 'அயனாம்சம்' : 'Ayanamsa System'}</span>
            <select id="setting-ayanamsa">
              ${AYANAMSA_OPTIONS.map(
                (o) => `<option value="${o.id}" ${s.ayanamsa === o.id ? 'selected' : ''}>${lang === 'ta' ? o.ta : o.label} — ${o.note}</option>`
              ).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>${lang === 'ta' ? 'தமிழ் மாதப் பிறப்பு விதி (சங்கிரமணம்)' : 'Tamil Month Start (Sankramanam Rule)'}</span>
            <select id="setting-sankramana">
              <option value="sunset" ${s.sankramanaRule === 'sunset' ? 'selected' : ''}>${lang === 'ta' ? 'சூரிய அஸ்தமன விதி (பாரம்பரிய தமிழ் திருக்கணிதம்)' : 'Sunset Rule (Traditional Tamil Thirukanitham)'}</option>
              <option value="sunrise" ${s.sankramanaRule === 'sunrise' ? 'selected' : ''}>${lang === 'ta' ? 'சூரிய உதய விதி (உதயாதி)' : 'Sunrise Rule (Day 1 if before sunrise)'}</option>
              <option value="midnight" ${s.sankramanaRule === 'midnight' ? 'selected' : ''}>${lang === 'ta' ? 'நள்ளிரவு விதி (சிவில் தேதி)' : 'Midnight Rule (Civil date of ingress)'}</option>
            </select>
          </label>
          <label class="field-label">
            <span>${lang === 'ta' ? 'ஏகாதசி விரத மரபு' : 'Ekadashi Observance Tradition'}</span>
            <select id="setting-ekadashi">
              <option value="smarta" ${s.ekadashiTradition === 'smarta' ? 'selected' : ''}>${lang === 'ta' ? 'ஸ்மார்த்த மரபு (உதய திதி)' : 'Smarta (Udaya Tithi at sunrise)'}</option>
              <option value="vaishnava" ${s.ekadashiTradition === 'vaishnava' ? 'selected' : ''}>${lang === 'ta' ? 'வைஷ்ணவ மரபு (சுத்த ஏகாதசி / தசமி வேதை இன்றி)' : 'Vaishnava (Suddha Ekadashi, Dashami-free Arunodaya)'}</option>
            </select>
          </label>
        </div>
      </article>

      <article class="glass panel-card">
        <div class="eyebrow">${lang === 'ta' ? 'ஊர் & நேர மண்டலம்' : 'OBSERVER COORDINATES'}</div>
        <h3>${lang === 'ta' ? 'தனிப்பயன் ஊர் அமைப்பு' : 'Custom Location & Timezone'}</h3>
        <div class="form-stack">
          <label class="field-label">
            <span>${lang === 'ta' ? 'ஊர் பெயர்' : 'Location Name'}</span>
            <input type="text" id="setting-loc-name" value="${escapeAttr(state.location.name)}" placeholder="e.g. Thanjavur">
          </label>
          <div class="form-row-2">
            <label class="field-label">
              <span>${lang === 'ta' ? 'அட்சரேகை (Lat)' : 'Latitude'}</span>
              <input type="number" step="0.0001" id="setting-lat" value="${state.location.lat}">
            </label>
            <label class="field-label">
              <span>${lang === 'ta' ? 'தீர்க்கரேகை (Lon)' : 'Longitude'}</span>
              <input type="number" step="0.0001" id="setting-lon" value="${state.location.lon}">
            </label>
          </div>
          <label class="field-label">
            <span>${lang === 'ta' ? 'நேர மண்டலம் (IANA)' : 'Timezone (IANA)'}</span>
            <select id="setting-tz">
              ${Array.from(new Set([state.location.timezone, ...TIMEZONES])).map(
                (tz) => `<option value="${tz}" ${state.location.timezone === tz ? 'selected' : ''}>${tz}</option>`
              ).join('')}
            </select>
          </label>
          <div class="btn-row">
            <button type="button" class="button button-primary" id="setting-save-loc">${t(lang, 'saveLocation')}</button>
          </div>
        </div>
      </article>

      <article class="glass panel-card">
        <div class="eyebrow">${lang === 'ta' ? 'தோற்றம்' : 'APPEARANCE'}</div>
        <h3>${lang === 'ta' ? 'மொழி & தீம்' : 'Language & Theme'}</h3>
        <div class="form-stack">
          <div class="toggle-group">
            <button type="button" class="button ${s.theme === 'dark' ? 'button-active' : ''}" data-theme-pick="dark">☾ ${lang === 'ta' ? 'இருள் தீம்' : 'Dark Mode'}</button>
            <button type="button" class="button ${s.theme === 'light' ? 'button-active' : ''}" data-theme-pick="light">☼ ${lang === 'ta' ? 'ஒளி தீம்' : 'Light Mode'}</button>
          </div>
          <div class="toggle-group">
            <button type="button" class="button ${lang === 'en' ? 'button-active' : ''}" data-lang-pick="en">English</button>
            <button type="button" class="button ${lang === 'ta' ? 'button-active' : ''}" data-lang-pick="ta">தமிழ்</button>
          </div>
          <div class="btn-row">
            <button type="button" class="button" id="setting-clear-cache">${t(lang, 'clearCache')}</button>
            <button type="button" class="button button-danger" id="setting-reset">${t(lang, 'resetDefaults')}</button>
          </div>
        </div>
      </article>
    </div>
  `;

  root.querySelector('#setting-ayanamsa').addEventListener('change', (e) => {
    actions.updateSettings({ ayanamsa: e.target.value });
  });
  root.querySelector('#setting-sankramana').addEventListener('change', (e) => {
    actions.updateSettings({ sankramanaRule: e.target.value });
  });
  root.querySelector('#setting-ekadashi').addEventListener('change', (e) => {
    actions.updateSettings({ ekadashiTradition: e.target.value });
  });
  root.querySelector('#setting-save-loc').addEventListener('click', () => {
    const name = root.querySelector('#setting-loc-name').value.trim() || 'Custom Location';
    const lat = Number(root.querySelector('#setting-lat').value);
    const lon = Number(root.querySelector('#setting-lon').value);
    const tz = root.querySelector('#setting-tz').value;
    actions.applyCustomLocation(`${lat}, ${lon}`, tz, name);
  });
  root.querySelectorAll('[data-theme-pick]').forEach((btn) =>
    btn.addEventListener('click', () => actions.setTheme(btn.dataset.themePick))
  );
  root.querySelectorAll('[data-lang-pick]').forEach((btn) =>
    btn.addEventListener('click', () => actions.setLanguage(btn.dataset.langPick))
  );
  root.querySelector('#setting-clear-cache').addEventListener('click', () => actions.clearCache());
  root.querySelector('#setting-reset').addEventListener('click', () => actions.resetAll());
}

function escapeAttr(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
