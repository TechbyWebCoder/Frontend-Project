const ACCORDION_ITEMS = [
  {
    id: 'aria-roving-tabindex',
    tag: 'Tabs',
    title: 'Why use roving tabindex on ARIA tablists?',
    body: 'Following the WAI-ARIA Tabs pattern, only the active tab sits in the Tab order (tabindex="0"), while ArrowLeft/ArrowRight move focus across sibling tabs. This keeps keyboard navigation fast across pages with many widgets.',
  },
  {
    id: 'details-name-attr',
    tag: 'Accordion',
    title: 'How does the native HTML <details name="..."> attribute work?',
    body: 'When multiple <details> elements share the same name attribute, the browser automatically closes siblings when a new one opens—delivering exclusive accordion behavior without custom JavaScript state.',
  },
  {
    id: 'hash-deep-linking',
    tag: 'Routing',
    title: 'How do URL hash deep links preserve tab and accordion state?',
    body: 'State is encoded in location.hash (for example #tab=a11y&item=hash-deep-linking). On initial load and hashchange events, the parser activates the matching tab, expands the target <details>, and scrolls it smoothly into view.',
  },
  {
    id: 'print-and-find',
    tag: 'UX',
    title: 'Does Ctrl+F in-page search interact with closed <details>?',
    body: 'Modern browsers support find-in-page auto-expansion on closed <details> disclosures (via hidden="until-found" semantics), making native <details> far friendlier than display:none divs.',
  },
  {
    id: 'reduced-motion-scroll',
    tag: 'Motion',
    title: 'How does smooth scroll respect reduced motion?',
    body: 'CSS sets html { scroll-behavior: smooth } inside normal motion contexts and falls back to scroll-behavior: auto under @media (prefers-reduced-motion: reduce), mirrored in JavaScript scrollIntoView calls.',
  },
];

const THEME_CYCLE = ['system', 'light', 'dark'];

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  activeTab: 'architecture',
  activeItem: '',
  exclusive: false,
  query: '',
};

const els = {
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  tablist: document.getElementById('doc-tablist'),
  tabs: Array.from(document.querySelectorAll('[role="tab"]')),
  panels: Array.from(document.querySelectorAll('[role="tabpanel"]')),
  hashReadout: document.getElementById('hash-readout'),
  exclusiveToggle: document.getElementById('exclusive-toggle'),
  expandAllBtn: document.getElementById('expand-all-btn'),
  collapseAllBtn: document.getElementById('collapse-all-btn'),
  accordionSearch: document.getElementById('accordion-search'),
  copyLinkFeedback: document.getElementById('copy-link-feedback'),
  accordionList: document.getElementById('accordion-list'),
  accordionEmpty: document.getElementById('accordion-empty'),
  resetSearchBtn: document.getElementById('reset-search-btn'),
};

function debounce(fn, wait = 150) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeLabel.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('forma-tabs-theme', theme);
  } catch {
    // Ignore storage failures.
  }
}

function buildHash() {
  const params = new URLSearchParams();
  params.set('tab', state.activeTab);
  if (state.activeItem) params.set('item', state.activeItem);
  return `#${params.toString()}`;
}

function syncHash() {
  const nextHash = buildHash();
  els.hashReadout.textContent = nextHash;
  if (location.hash !== nextHash) {
    history.replaceState(null, '', nextHash);
  }
}

function activateTab(tabKey, updateUrl = true) {
  const exists = els.tabs.some((tab) => tab.dataset.tab === tabKey);
  state.activeTab = exists ? tabKey : 'architecture';

  for (const tab of els.tabs) {
    const active = tab.dataset.tab === state.activeTab;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  }

  for (const panel of els.panels) {
    const targetId = `panel-${state.activeTab}`;
    panel.hidden = panel.id !== targetId;
  }

  if (updateUrl) syncHash();
}

function renderAccordions() {
  const clean = state.query.trim().toLowerCase();
  const matches = ACCORDION_ITEMS.filter(
    (entry) =>
      clean === '' ||
      entry.title.toLowerCase().includes(clean) ||
      entry.body.toLowerCase().includes(clean) ||
      entry.tag.toLowerCase().includes(clean)
  );

  els.accordionEmpty.hidden = matches.length > 0;

  els.accordionList.replaceChildren(
    ...matches.map((entry) => {
      const details = document.createElement('details');
      details.className = 'accordion-item';
      details.id = entry.id;
      if (state.exclusive) details.setAttribute('name', 'docs-faq');
      if (state.activeItem === entry.id) {
        details.open = true;
        details.classList.add('is-targeted');
      }

      const summary = document.createElement('summary');
      summary.textContent = entry.title;

      const body = document.createElement('div');
      body.className = 'accordion-body';
      const p = document.createElement('p');
      p.textContent = entry.body;

      const foot = document.createElement('div');
      foot.className = 'accordion-foot';
      const tag = document.createElement('span');
      tag.textContent = `Topic: ${entry.tag}`;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn-outline btn-sm';
      copyBtn.dataset.deepLink = entry.id;
      copyBtn.textContent = 'Copy Deep Link';

      foot.append(tag, copyBtn);
      body.append(p, foot);
      details.append(summary, body);

      details.addEventListener('toggle', () => {
        if (details.open) {
          state.activeItem = entry.id;
          syncHash();
        } else if (state.activeItem === entry.id) {
          state.activeItem = '';
          syncHash();
        }
      });

      return details;
    })
  );
}

function applyHashFromLocation() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw) {
    activateTab('architecture', false);
    syncHash();
    return;
  }

  const params = new URLSearchParams(raw);
  const tab = params.get('tab');
  const item = params.get('item');

  if (tab) activateTab(tab, false);
  if (item) {
    state.activeItem = item;
    renderAccordions();
    const targetEl = document.getElementById(item);
    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  }
  els.hashReadout.textContent = buildHash();
}

function init() {
  setTheme(state.theme);
  renderAccordions();
  applyHashFromLocation();

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  els.tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    activateTab(tab.dataset.tab || 'architecture', true);
  });

  els.tablist.addEventListener('keydown', (event) => {
    const activeIndex = els.tabs.findIndex((tab) => tab.dataset.tab === state.activeTab);
    let nextIndex = -1;

    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % els.tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + els.tabs.length) % els.tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = els.tabs.length - 1;

    if (nextIndex === -1) return;
    event.preventDefault();
    const nextTab = els.tabs[nextIndex];
    nextTab.focus();
    activateTab(nextTab.dataset.tab || 'architecture', true);
  });

  els.exclusiveToggle.addEventListener('change', () => {
    state.exclusive = els.exclusiveToggle.checked;
    renderAccordions();
  });

  els.expandAllBtn.addEventListener('click', () => {
    if (state.exclusive) {
      state.exclusive = false;
      els.exclusiveToggle.checked = false;
      renderAccordions();
    }
    for (const details of els.accordionList.querySelectorAll('details')) {
      details.open = true;
    }
  });

  els.collapseAllBtn.addEventListener('click', () => {
    for (const details of els.accordionList.querySelectorAll('details')) {
      details.open = false;
    }
    state.activeItem = '';
    syncHash();
  });

  els.accordionSearch.addEventListener(
    'input',
    debounce((event) => {
      state.query = event.target.value;
      renderAccordions();
    }, 150)
  );

  els.resetSearchBtn.addEventListener('click', () => {
    state.query = '';
    els.accordionSearch.value = '';
    renderAccordions();
  });

  els.accordionList.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-deep-link]');
    if (!btn) return;
    state.activeItem = btn.dataset.deepLink || '';
    syncHash();
    const fullUrl = `${location.origin}${location.pathname}${buildHash()}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      els.copyLinkFeedback.textContent = `Copied deep link for #${state.activeItem}.`;
    } catch {
      els.copyLinkFeedback.textContent = `Updated hash to ${buildHash()}.`;
    }
  });

  window.addEventListener('hashchange', applyHashFromLocation);
}

init();
