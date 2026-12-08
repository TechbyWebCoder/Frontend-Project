const STORAGE_PREFS = 'aurora-bento-prefs';
const STORAGE_TASKS = 'aurora-bento-tasks';
const STORAGE_NOTE = 'aurora-bento-note';

const TILE_LABELS = {
  focus: 'Focus Timer',
  metrics: 'Velocity Pulse',
  tasks: 'Sprint Checklist',
  glass: 'Glass & Accent Lab',
  notes: 'Quick Capture',
  clock: 'Environment & Clock',
};

const VELOCITY_DATA = {
  shipped: {
    summary: '19 tasks shipped this week · Peak on Thursday',
    days: [
      ['Mon', 2],
      ['Tue', 3],
      ['Wed', 2],
      ['Thu', 5],
      ['Fri', 4],
      ['Sat', 2],
      ['Sun', 1],
    ],
    max: 6,
  },
  focus: {
    summary: '24.5 deep-work hours logged · +18% vs prior week',
    days: [
      ['Mon', 4.0],
      ['Tue', 4.5],
      ['Wed', 3.5],
      ['Thu', 5.0],
      ['Fri', 4.5],
      ['Sat', 2.0],
      ['Sun', 1.0],
    ],
    max: 6,
  },
};

const DEFAULT_TASKS = [
  { id: 't1', text: 'Audit container query breakpoints at 320px', done: true },
  { id: 't2', text: 'Verify glass surface AA text contrast', done: false },
  { id: 't3', text: 'Ship View Transitions layout switcher', done: false },
];

const THEME_CYCLE = ['system', 'light', 'dark'];
const RING_CIRCUMFERENCE = 2 * Math.PI * 50;
const FOCUS_SECONDS = 25 * 60;

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  accent: document.documentElement.dataset.accent || 'cobalt',
  frost: document.documentElement.dataset.frost || 'frosted',
  layout: 'editorial',
  hiddenTiles: [],
  presence: 'deep-work',
  metricKey: 'shipped',
  remainingSec: FOCUS_SECONDS,
  timerInterval: null,
  tasks: structuredClone(DEFAULT_TASKS),
};

const els = {
  bentoGrid: document.getElementById('bento-grid'),
  emptyBoard: document.getElementById('empty-board'),
  restoreBoardBtn: document.getElementById('restore-board-btn'),
  layoutButtons: Array.from(document.querySelectorAll('[data-layout]')),
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  tileToggles: document.getElementById('tile-toggles'),
  showAllTiles: document.getElementById('show-all-tiles'),
  ringProgress: document.getElementById('ring-progress'),
  timerReadout: document.getElementById('timer-readout'),
  timerToggle: document.getElementById('timer-toggle'),
  timerReset: document.getElementById('timer-reset'),
  velocitySvg: document.getElementById('velocity-svg'),
  velocitySummary: document.getElementById('velocity-summary'),
  metricButtons: Array.from(document.querySelectorAll('[data-metric]')),
  taskForm: document.getElementById('task-form'),
  newTaskInput: document.getElementById('new-task-input'),
  taskList: document.getElementById('task-list'),
  taskCounter: document.getElementById('task-counter'),
  taskEmpty: document.getElementById('task-empty'),
  frostButtons: Array.from(document.querySelectorAll('[data-frost]')),
  accentButtons: Array.from(document.querySelectorAll('[data-accent]')),
  scratchpadInput: document.getElementById('scratchpad-input'),
  clearNoteBtn: document.getElementById('clear-note-btn'),
  noteMeta: document.getElementById('note-meta'),
  localClock: document.getElementById('local-clock'),
  localDate: document.getElementById('local-date'),
  networkStatus: document.getElementById('network-status'),
  presenceSelect: document.getElementById('presence-select'),
};

function savePrefs() {
  try {
    localStorage.setItem(
      STORAGE_PREFS,
      JSON.stringify({
        theme: state.theme,
        accent: state.accent,
        frost: state.frost,
        layout: state.layout,
        hiddenTiles: state.hiddenTiles,
        presence: state.presence,
      })
    );
  } catch {
    // Storage unavailable.
  }
}

function loadState() {
  try {
    const rawPrefs = localStorage.getItem(STORAGE_PREFS);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs);
      if (THEME_CYCLE.includes(parsed.theme)) state.theme = parsed.theme;
      if (parsed.accent) state.accent = parsed.accent;
      if (parsed.frost) state.frost = parsed.frost;
      if (parsed.layout) state.layout = parsed.layout;
      if (Array.isArray(parsed.hiddenTiles)) state.hiddenTiles = parsed.hiddenTiles;
      if (parsed.presence) state.presence = parsed.presence;
    }

    const rawTasks = localStorage.getItem(STORAGE_TASKS);
    if (rawTasks) {
      const parsedTasks = JSON.parse(rawTasks);
      if (Array.isArray(parsedTasks)) state.tasks = parsedTasks;
    }

    const savedNote = localStorage.getItem(STORAGE_NOTE);
    if (typeof savedNote === 'string') {
      els.scratchpadInput.value = savedNote;
    }
  } catch {
    // Fallback to defaults silently.
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(state.tasks));
  } catch {
    // Ignore storage failures.
  }
}

function applyAppearance() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.accent = state.accent;
  document.documentElement.dataset.frost = state.frost;
  els.themeLabel.textContent = state.theme.charAt(0).toUpperCase() + state.theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${state.theme})`);

  for (const btn of els.frostButtons) {
    btn.classList.toggle('is-active', btn.dataset.frost === state.frost);
  }
  for (const btn of els.accentButtons) {
    btn.classList.toggle('is-active', btn.dataset.accent === state.accent);
  }
}

function applyLayout(nextLayout) {
  state.layout = nextLayout;
  const update = () => {
    els.bentoGrid.dataset.layout = nextLayout;
    for (const btn of els.layoutButtons) {
      const active = btn.dataset.layout === nextLayout;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  };

  if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(update);
  } else {
    update();
  }
}

function syncTileVisibility() {
  const tiles = Array.from(els.bentoGrid.querySelectorAll('.bento-tile'));
  let visibleCount = 0;

  for (const tile of tiles) {
    const id = tile.dataset.tileId;
    const isHidden = state.hiddenTiles.includes(id);
    tile.hidden = isHidden;
    if (!isHidden) visibleCount += 1;
  }

  els.emptyBoard.hidden = visibleCount > 0;
  els.bentoGrid.hidden = visibleCount === 0;
  renderTileToggles();
}

function renderTileToggles() {
  els.tileToggles.replaceChildren(
    ...Object.entries(TILE_LABELS).map(([id, label]) => {
      const row = document.createElement('label');
      row.className = 'toggle-row';
      const span = document.createElement('span');
      span.textContent = label;
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = !state.hiddenTiles.includes(id);
      checkbox.dataset.toggleTile = id;
      row.append(span, checkbox);
      return row;
    })
  );
}

function renderTimer() {
  const mins = String(Math.floor(state.remainingSec / 60)).padStart(2, '0');
  const secs = String(state.remainingSec % 60).padStart(2, '0');
  els.timerReadout.textContent = `${mins}:${secs}`;
  const fraction = (FOCUS_SECONDS - state.remainingSec) / FOCUS_SECONDS;
  els.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * fraction);
}

function toggleTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
    els.timerToggle.textContent = 'Resume';
    return;
  }

  els.timerToggle.textContent = 'Pause';
  state.timerInterval = setInterval(() => {
    if (state.remainingSec <= 0) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
      els.timerToggle.textContent = 'Start';
      return;
    }
    state.remainingSec -= 1;
    renderTimer();
  }, 1000);
}

function renderVelocityChart(key) {
  state.metricKey = key;
  const dataset = VELOCITY_DATA[key] || VELOCITY_DATA.shipped;
  els.velocitySummary.textContent = dataset.summary;

  for (const btn of els.metricButtons) {
    const active = btn.dataset.metric === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  const ns = 'http://www.w3.org/2000/svg';
  const nodes = [];
  dataset.days.forEach(([day, value], idx) => {
    const x = 18 + idx * 47;
    const barHeight = Math.max(12, Math.round((value / dataset.max) * 86));
    const y = 98 - barHeight;

    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(y));
    rect.setAttribute('width', '28');
    rect.setAttribute('height', String(barHeight));
    rect.setAttribute('rx', '6');
    rect.setAttribute('fill', 'currentColor');
    rect.setAttribute('fill-opacity', value === Math.max(...dataset.days.map((d) => d[1])) ? '0.92' : '0.45');

    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', String(x + 14));
    label.setAttribute('y', '118');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-size', '11');
    label.setAttribute('fill', 'currentColor');
    label.textContent = day;

    nodes.push(rect, label);
  });

  els.velocitySvg.replaceChildren(...nodes);
}

function renderTasks() {
  const doneCount = state.tasks.filter((t) => t.done).length;
  els.taskCounter.textContent = `${doneCount} / ${state.tasks.length}`;
  els.taskEmpty.hidden = state.tasks.length > 0;

  els.taskList.replaceChildren(
    ...state.tasks.map((task) => {
      const li = document.createElement('li');
      li.className = task.done ? 'task-item is-done' : 'task-item';

      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.dataset.taskToggle = task.id;

      const text = document.createElement('span');
      text.textContent = task.text;
      label.append(checkbox, text);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'task-del';
      delBtn.dataset.taskDelete = task.id;
      delBtn.setAttribute('aria-label', `Delete ${task.text}`);
      delBtn.textContent = '×';

      li.append(label, delBtn);
      return li;
    })
  );
}

function updateNoteMeta() {
  const len = els.scratchpadInput.value.length;
  els.noteMeta.textContent = `${len} character${len === 1 ? '' : 's'} · Saved locally`;
}

function updateClock() {
  const now = new Date();
  els.localClock.textContent = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
  els.localDate.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);
}

function updateNetworkStatus() {
  const online = navigator.onLine;
  els.networkStatus.textContent = online ? 'Online · Sync Ready' : 'Offline · Local Mode';
}

function init() {
  loadState();
  applyAppearance();
  applyLayout(state.layout);
  syncTileVisibility();
  renderTimer();
  renderVelocityChart(state.metricKey);
  renderTasks();
  updateNoteMeta();
  updateClock();
  updateNetworkStatus();
  els.presenceSelect.value = state.presence;

  setInterval(updateClock, 15000);
  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);

  els.themeBtn.addEventListener('click', () => {
    state.theme = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    applyAppearance();
    savePrefs();
  });

  for (const btn of els.layoutButtons) {
    btn.addEventListener('click', () => {
      applyLayout(btn.dataset.layout || 'editorial');
      savePrefs();
    });
  }

  els.tileToggles.addEventListener('change', (event) => {
    const id = event.target.dataset?.toggleTile;
    if (!id) return;
    if (event.target.checked) {
      state.hiddenTiles = state.hiddenTiles.filter((item) => item !== id);
    } else if (!state.hiddenTiles.includes(id)) {
      state.hiddenTiles.push(id);
    }
    syncTileVisibility();
    savePrefs();
  });

  const restoreAll = () => {
    state.hiddenTiles = [];
    syncTileVisibility();
    savePrefs();
  };

  els.showAllTiles.addEventListener('click', restoreAll);
  els.restoreBoardBtn.addEventListener('click', restoreAll);

  els.timerToggle.addEventListener('click', toggleTimer);
  els.timerReset.addEventListener('click', () => {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
    state.remainingSec = FOCUS_SECONDS;
    els.timerToggle.textContent = 'Start';
    renderTimer();
  });

  for (const btn of els.metricButtons) {
    btn.addEventListener('click', () => renderVelocityChart(btn.dataset.metric || 'shipped'));
  }

  els.taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = els.newTaskInput.value.trim();
    if (!text) return;
    state.tasks.unshift({ id: `t-${Date.now()}`, text, done: false });
    els.newTaskInput.value = '';
    renderTasks();
    saveTasks();
  });

  els.taskList.addEventListener('click', (event) => {
    const delId = event.target.dataset?.taskDelete;
    if (delId) {
      state.tasks = state.tasks.filter((item) => item.id !== delId);
      renderTasks();
      saveTasks();
      return;
    }

    const toggleId = event.target.dataset?.taskToggle;
    if (toggleId) {
      state.tasks = state.tasks.map((item) =>
        item.id === toggleId ? { ...item, done: !item.done } : item
      );
      renderTasks();
      saveTasks();
    }
  });

  for (const btn of els.frostButtons) {
    btn.addEventListener('click', () => {
      state.frost = btn.dataset.frost || 'frosted';
      applyAppearance();
      savePrefs();
    });
  }

  for (const btn of els.accentButtons) {
    btn.addEventListener('click', () => {
      state.accent = btn.dataset.accent || 'cobalt';
      applyAppearance();
      savePrefs();
    });
  }

  els.scratchpadInput.addEventListener('input', () => {
    updateNoteMeta();
    try {
      localStorage.setItem(STORAGE_NOTE, els.scratchpadInput.value);
    } catch {
      // Ignore storage errors.
    }
  });

  els.clearNoteBtn.addEventListener('click', () => {
    els.scratchpadInput.value = '';
    updateNoteMeta();
    try {
      localStorage.removeItem(STORAGE_NOTE);
    } catch {
      // Ignore storage errors.
    }
  });

  els.presenceSelect.addEventListener('change', () => {
    state.presence = els.presenceSelect.value;
    savePrefs();
  });
}

init();
