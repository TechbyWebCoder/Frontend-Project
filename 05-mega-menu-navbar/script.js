const THEME_CYCLE = ['system', 'light', 'dark'];

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  activePanel: null,
  hoverCloseTimer: null,
};

const els = {
  header: document.getElementById('site-header'),
  desktopNav: document.getElementById('desktop-nav'),
  topMenu: document.getElementById('top-menu'),
  triggers: Array.from(document.querySelectorAll('.nav-trigger')),
  topItems: Array.from(document.querySelectorAll('.nav-trigger, .nav-direct')),
  panelShell: document.getElementById('mega-panel-shell'),
  panels: Array.from(document.querySelectorAll('.mega-panel')),
  navSearch: document.getElementById('nav-search'),
  searchResults: document.getElementById('search-results'),
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  mobileOpenBtn: document.getElementById('mobile-open-btn'),
  mobileCloseBtn: document.getElementById('mobile-close-btn'),
  mobileDrawer: document.getElementById('mobile-drawer'),
  breadcrumb: document.getElementById('breadcrumb'),
  activeTitle: document.getElementById('active-dest-title'),
  activeDesc: document.getElementById('active-dest-desc'),
  statePanel: document.getElementById('state-panel'),
  stateExpanded: document.getElementById('state-expanded'),
  stateRoute: document.getElementById('state-route'),
  eventLog: document.getElementById('event-log'),
  clearLogBtn: document.getElementById('clear-log-btn'),
};

const DESTINATIONS = Array.from(document.querySelectorAll('.mega-link, .spotlight-cta, .nav-direct')).map((link) => ({
  title: link.dataset.dest || link.textContent.trim(),
  href: link.getAttribute('href') || '#overview',
  summary: link.querySelector('small')?.textContent?.trim() || 'Direct platform destination.',
}));

function debounce(fn, wait = 140) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function logEvent(message) {
  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  li.textContent = `[${time}] ${message}`;
  els.eventLog.prepend(li);
  while (els.eventLog.children.length > 8) {
    els.eventLog.lastElementChild?.remove();
  }
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeLabel.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('nexus-nav-theme', theme);
  } catch {
    // Ignore storage failures.
  }
}

function closeMegaMenu(restoreFocus = false) {
  if (!state.activePanel) return;
  const prevPanel = state.activePanel;
  const trigger = els.triggers.find((btn) => btn.dataset.panel === prevPanel);

  state.activePanel = null;
  els.panelShell.hidden = true;
  for (const panel of els.panels) panel.hidden = true;
  for (const btn of els.triggers) btn.setAttribute('aria-expanded', 'false');

  els.statePanel.textContent = 'None';
  els.stateExpanded.textContent = 'false';
  logEvent(`Closed panel "${prevPanel}"`);

  if (restoreFocus && trigger) {
    trigger.focus();
  }
}

function openMegaMenu(panelKey, focusFirstLink = false) {
  clearTimeout(state.hoverCloseTimer);
  const targetId = `panel-${panelKey}`;
  const targetPanel = document.getElementById(targetId);
  if (!targetPanel) return;

  state.activePanel = panelKey;
  els.panelShell.hidden = false;

  for (const panel of els.panels) {
    panel.hidden = panel !== targetPanel;
  }

  for (const btn of els.triggers) {
    const active = btn.dataset.panel === panelKey;
    btn.setAttribute('aria-expanded', String(active));
  }

  els.statePanel.textContent = panelKey;
  els.stateExpanded.textContent = 'true';
  logEvent(`Opened panel "${panelKey}"`);

  if (focusFirstLink) {
    const firstLink = targetPanel.querySelector('a');
    firstLink?.focus();
  }
}

function selectDestination(title) {
  els.breadcrumb.textContent = `Nexus / ${title}`;
  els.activeTitle.textContent = title;
  els.activeDesc.textContent = `Navigated smoothly to "${title}". Focus management, breadcrumbs, and active panel cleanup executed with zero page reload.`;
  els.stateRoute.textContent = title;
  logEvent(`Selected destination "${title}"`);
  closeMegaMenu(false);
  if (els.mobileDrawer.open) els.mobileDrawer.close();
  hideSearchDropdown();
}

function hideSearchDropdown() {
  els.searchResults.hidden = true;
  els.navSearch.setAttribute('aria-expanded', 'false');
}

function renderSearchResults(query) {
  const clean = query.trim().toLowerCase();
  if (!clean) {
    hideSearchDropdown();
    return;
  }

  const matches = DESTINATIONS.filter(
    (item) =>
      item.title.toLowerCase().includes(clean) ||
      item.summary.toLowerCase().includes(clean)
  );

  els.searchResults.hidden = false;
  els.navSearch.setAttribute('aria-expanded', 'true');

  if (matches.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'search-empty';
    empty.textContent = `No navigation links match "${query}".`;
    els.searchResults.replaceChildren(empty);
    return;
  }

  els.searchResults.replaceChildren(
    ...matches.map((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-option';
      btn.dataset.dest = item.title;

      const strong = document.createElement('strong');
      strong.textContent = item.title;
      const span = document.createElement('span');
      span.textContent = item.summary;

      btn.append(strong, span);
      return btn;
    })
  );
}

function initEvents() {
  setTheme(state.theme);
  logEvent('Navigation ready');

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  // Trigger clicks & keyboard navigation across top-level nav
  for (const item of els.topItems) {
    if (item.classList.contains('nav-trigger')) {
      const panelKey = item.dataset.panel;

      item.addEventListener('click', () => {
        if (state.activePanel === panelKey) {
          closeMegaMenu(false);
        } else {
          openMegaMenu(panelKey, false);
        }
      });

      item.addEventListener('pointerenter', () => {
        clearTimeout(state.hoverCloseTimer);
        openMegaMenu(panelKey, false);
      });
    }

    item.addEventListener('keydown', (event) => {
      const index = els.topItems.indexOf(item);
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = els.topItems[(index + 1) % els.topItems.length];
        next.focus();
        if (state.activePanel && next.dataset.panel) {
          openMegaMenu(next.dataset.panel, false);
        } else if (state.activePanel && !next.dataset.panel) {
          closeMegaMenu(false);
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = els.topItems[(index - 1 + els.topItems.length) % els.topItems.length];
        prev.focus();
        if (state.activePanel && prev.dataset.panel) {
          openMegaMenu(prev.dataset.panel, false);
        } else if (state.activePanel && !prev.dataset.panel) {
          closeMegaMenu(false);
        }
      } else if (event.key === 'ArrowDown' && item.dataset.panel) {
        event.preventDefault();
        openMegaMenu(item.dataset.panel, true);
      }
    });
  }

  // Hover intent grace period between trigger row and open mega panel
  els.desktopNav.addEventListener('pointerleave', () => {
    if (!state.activePanel) return;
    state.hoverCloseTimer = setTimeout(() => closeMegaMenu(false), 140);
  });

  els.desktopNav.addEventListener('pointerenter', () => {
    clearTimeout(state.hoverCloseTimer);
  });

  // Escape & outside interactions
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.activePanel) {
        event.preventDefault();
        closeMegaMenu(true);
      }
      if (!els.searchResults.hidden) {
        hideSearchDropdown();
      }
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (!els.desktopNav.contains(event.target)) {
      closeMegaMenu(false);
    }
    if (!event.target.closest('.quick-search-wrap')) {
      hideSearchDropdown();
    }
  });

  // Handle destination selections uniformly via event delegation
  document.addEventListener('click', (event) => {
    const destEl = event.target.closest('[data-dest]');
    if (!destEl) return;
    event.preventDefault();
    selectDestination(destEl.dataset.dest || 'Overview');
  });

  // Quick search
  els.navSearch.addEventListener(
    'input',
    debounce((event) => renderSearchResults(event.target.value), 140)
  );

  els.navSearch.addEventListener('focus', () => {
    if (els.navSearch.value.trim()) {
      renderSearchResults(els.navSearch.value);
    }
  });

  // Mobile drawer
  els.mobileOpenBtn.addEventListener('click', () => {
    els.mobileOpenBtn.setAttribute('aria-expanded', 'true');
    els.mobileDrawer.showModal();
    logEvent('Opened mobile drawer');
  });

  els.mobileCloseBtn.addEventListener('click', () => {
    els.mobileDrawer.close();
  });

  els.mobileDrawer.addEventListener('close', () => {
    els.mobileOpenBtn.setAttribute('aria-expanded', 'false');
    logEvent('Closed mobile drawer');
  });

  els.clearLogBtn.addEventListener('click', () => {
    els.eventLog.replaceChildren();
  });
}

initEvents();
