/**
 * Sidebar & mobile drawer navigation module.
 */

import { NAV } from './config.js';
import { t } from './language.js';

export function mountNavigation(root, currentPage, onSelect, lang) {
  root.innerHTML = NAV.map(
    (item) => `
      <a href="#${item.id}" class="nav-item${currentPage === item.id ? ' active' : ''}" data-page="${item.id}" ${currentPage === item.id ? 'aria-current="page"' : ''}>
        <span class="nav-icon" aria-hidden="true"><i class="bi ${item.icon}"></i></span>
        <span class="nav-text">${t(lang, item.label)}</span>
      </a>
    `
  ).join('');

  root.querySelectorAll('[data-page]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      onSelect(link.dataset.page);
    });
  });
}

export function setDrawerOpen(open, sidebar, scrim, menuToggle) {
  sidebar.classList.toggle('open', open);
  scrim.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    document.body.classList.add('drawer-open');
  } else {
    document.body.classList.remove('drawer-open');
  }
}
