const STORAGE_KEY = 'theme-workbench-prefs';
const MODES = ['system', 'light', 'dark'];

const ANTI_FOUC_SNIPPET = `/* Place synchronously inside <head> before stylesheets */
(() => {
  try {
    const prefs = JSON.parse(localStorage.getItem('theme-workbench-prefs') || '{}');
    if (prefs.theme) {
      document.documentElement.dataset.theme = prefs.theme;
      document.documentElement.style.colorScheme =
        prefs.theme === 'system' ? 'light dark' : prefs.theme;
    }
  } catch {}
})();`;

const osDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  palette: document.documentElement.dataset.palette || 'ocean',
  contrast: document.documentElement.dataset.contrast || 'standard',
};

const els = {
  radiogroup: document.getElementById('theme-radiogroup'),
  modeButtons: Array.from(document.querySelectorAll('.mode-btn')),
  paletteButtons: Array.from(document.querySelectorAll('.palette-btn')),
  contrastToggle: document.getElementById('contrast-toggle'),
  resetPrefsBtn: document.getElementById('reset-prefs-btn'),
  statusMode: document.getElementById('status-mode'),
  statusOs: document.getElementById('status-os'),
  statusResolved: document.getElementById('status-resolved'),
  foucCode: document.getElementById('fouc-code'),
  copyFoucBtn: document.getElementById('copy-fouc-btn'),
  copyFoucMsg: document.getElementById('copy-fouc-msg'),
  contrastCards: document.getElementById('contrast-cards'),
  tokenTbody: document.getElementById('token-tbody'),
  syncNote: document.getElementById('sync-note'),
};

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures.
  }
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (MODES.includes(parsed.theme)) state.theme = parsed.theme;
    if (parsed.palette) state.palette = parsed.palette;
    if (parsed.contrast) state.contrast = parsed.contrast;
  } catch {
    // Fallback to initial document attributes.
  }
}

function parseRgbChannels(cssColor) {
  const probe = document.createElement('span');
  probe.style.color = cssColor;
  probe.style.display = 'none';
  document.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();

  const match = resolved.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return { rgb: resolved, r: 0, g: 0, b: 0 };
  return {
    rgb: resolved,
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function computeContrast(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function renderAudit() {
  const tokens = ['--bg', '--surface', '--text', '--text-muted', '--accent', '--accent-ink'];
  const computed = {};

  for (const token of tokens) {
    computed[token] = parseRgbChannels(`var(${token})`);
  }

  const pairs = [
    { label: 'Body Text / Surface', fg: computed['--text'], bg: computed['--surface'] },
    { label: 'Muted Text / Surface', fg: computed['--text-muted'], bg: computed['--surface'] },
    { label: 'Button Ink / Accent', fg: computed['--accent-ink'], bg: computed['--accent'] },
  ];

  els.contrastCards.replaceChildren(
    ...pairs.map((pair) => {
      const ratio = computeContrast(pair.fg, pair.bg);
      const grade = ratio >= 7 ? 'WCAG AAA' : ratio >= 4.5 ? 'WCAG AA' : 'Large Text AA';

      const card = document.createElement('div');
      card.className = 'contrast-card';

      const title = document.createElement('span');
      title.className = 'contrast-pair';
      title.textContent = pair.label;

      const value = document.createElement('strong');
      value.className = 'contrast-ratio';
      value.textContent = `${ratio.toFixed(2)}:1`;

      const badge = document.createElement('span');
      badge.className = 'grade-badge';
      badge.textContent = grade;

      card.append(title, value, badge);
      return card;
    })
  );

  els.tokenTbody.replaceChildren(
    ...tokens.map((token) => {
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const code = document.createElement('code');
      code.textContent = token;
      nameCell.append(code);

      const rgbCell = document.createElement('td');
      rgbCell.textContent = computed[token].rgb;

      const swatchCell = document.createElement('td');
      const swatch = document.createElement('span');
      swatch.className = 'swatch-dot';
      swatch.style.backgroundColor = computed[token].rgb;
      swatchCell.append(swatch);

      row.append(nameCell, rgbCell, swatchCell);
      return row;
    })
  );
}

function applyThemeState() {
  const root = document.documentElement;
  root.dataset.theme = state.theme;
  root.dataset.palette = state.palette;
  root.dataset.contrast = state.contrast;
  root.style.colorScheme = state.theme === 'system' ? 'light dark' : state.theme;

  for (const btn of els.modeButtons) {
    const active = btn.dataset.mode === state.theme;
    btn.setAttribute('aria-checked', String(active));
    btn.tabIndex = active ? 0 : -1;
  }

  for (const btn of els.paletteButtons) {
    btn.classList.toggle('is-active', btn.dataset.palette === state.palette);
  }

  els.contrastToggle.checked = state.contrast === 'high';

  const osPref = osDarkMedia.matches ? 'dark' : 'light';
  const resolved = state.theme === 'system' ? osPref : state.theme;

  els.statusMode.textContent = state.theme;
  els.statusOs.textContent = osPref;
  els.statusResolved.textContent = resolved;

  requestAnimationFrame(renderAudit);
}

function init() {
  loadPrefs();
  els.foucCode.textContent = ANTI_FOUC_SNIPPET;
  applyThemeState();

  els.radiogroup.addEventListener('click', (event) => {
    const btn = event.target.closest('.mode-btn');
    if (!btn) return;
    state.theme = btn.dataset.mode || 'system';
    applyThemeState();
    savePrefs();
  });

  els.radiogroup.addEventListener('keydown', (event) => {
    const currentIndex = MODES.indexOf(state.theme);
    let nextIndex = -1;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % MODES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + MODES.length) % MODES.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = MODES.length - 1;
    }

    if (nextIndex === -1) return;
    event.preventDefault();
    state.theme = MODES[nextIndex];
    applyThemeState();
    savePrefs();
    els.modeButtons[nextIndex]?.focus();
  });

  for (const btn of els.paletteButtons) {
    btn.addEventListener('click', () => {
      state.palette = btn.dataset.palette || 'ocean';
      applyThemeState();
      savePrefs();
    });
  }

  els.contrastToggle.addEventListener('change', () => {
    state.contrast = els.contrastToggle.checked ? 'high' : 'standard';
    applyThemeState();
    savePrefs();
  });

  els.resetPrefsBtn.addEventListener('click', () => {
    state.theme = 'system';
    state.palette = 'ocean';
    state.contrast = 'standard';
    applyThemeState();
    savePrefs();
    els.syncNote.textContent = 'Preferences reset to system defaults.';
  });

  els.copyFoucBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(ANTI_FOUC_SNIPPET);
      els.copyFoucMsg.textContent = 'Anti-FOUC script copied to clipboard.';
    } catch {
      els.copyFoucMsg.textContent = 'Clipboard unavailable; select snippet manually.';
    }
  });

  osDarkMedia.addEventListener('change', () => {
    applyThemeState();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    loadPrefs();
    applyThemeState();
    els.syncNote.textContent = 'Synced updated theme preferences from another open tab.';
  });
}

init();
