const THEME_CYCLE = ['system', 'light', 'dark'];

const TOAST_MESSAGES = {
  info: { title: 'Sync Notice', body: 'Top-layer stack updated cleanly.' },
  success: { title: 'Saved', body: 'Changes committed to local state.' },
  warning: { title: 'Check Required', body: 'Manual popovers remain open on outside clicks.' },
  error: { title: 'Simulated Alert', body: 'Action blocked until validation passes.' },
};

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  items: [
    { id: 'i1', title: 'Audit Focus Trap', env: 'Production' },
    { id: 'i2', title: 'Test Popover Light-Dismiss', env: 'Staging' },
  ],
  toasts: [],
};

const els = {
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  openFormDialog: document.getElementById('open-form-dialog'),
  openConfirmDialog: document.getElementById('open-confirm-dialog'),
  openNonmodalDialog: document.getElementById('open-nonmodal-dialog'),
  formDialog: document.getElementById('form-dialog'),
  confirmDialog: document.getElementById('confirm-dialog'),
  nonmodalDialog: document.getElementById('nonmodal-dialog'),
  closeNonmodalBtn: document.getElementById('close-nonmodal-btn'),
  createItemForm: document.getElementById('create-item-form'),
  titleInput: document.getElementById('project-title-input'),
  titleError: document.getElementById('title-error'),
  itemList: document.getElementById('item-list'),
  itemCount: document.getElementById('item-count'),
  itemsEmpty: document.getElementById('items-empty'),
  actionsPopover: document.getElementById('actions-popover'),
  menuPopoverBtn: document.getElementById('menu-popover-btn'),
  toastRegion: document.getElementById('toast-region'),
  clearToastsBtn: document.getElementById('clear-toasts-btn'),
  activeFocusReadout: document.getElementById('active-focus-readout'),
  returnValueReadout: document.getElementById('return-value-readout'),
  toastCountReadout: document.getElementById('toast-count-readout'),
  overlayLog: document.getElementById('overlay-log'),
};

function logOverlay(eventText) {
  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  li.textContent = `[${time}] ${eventText}`;
  els.overlayLog.prepend(li);
  while (els.overlayLog.children.length > 8) {
    els.overlayLog.lastElementChild?.remove();
  }
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeLabel.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('overlay-kit-theme', theme);
  } catch {
    // Ignore storage errors.
  }
}

function renderItems() {
  els.itemCount.textContent = `${state.items.length} item${state.items.length === 1 ? '' : 's'}`;
  els.itemsEmpty.hidden = state.items.length > 0;

  els.itemList.replaceChildren(
    ...state.items.map((item) => {
      const li = document.createElement('li');
      li.className = 'item-row';

      const name = document.createElement('strong');
      name.textContent = item.title;

      const env = document.createElement('span');
      env.className = 'badge';
      env.textContent = item.env;

      li.append(name, env);
      return li;
    })
  );
}

function removeToast(id) {
  const entry = state.toasts.find((item) => item.id === id);
  if (!entry) return;
  clearTimeout(entry.timer);
  entry.node.remove();
  state.toasts = state.toasts.filter((item) => item.id !== id);
  els.toastCountReadout.textContent = String(state.toasts.length);
}

function pushToast(kind = 'info', customTitle = '', customBody = '') {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const preset = TOAST_MESSAGES[kind] || TOAST_MESSAGES.info;
  const title = customTitle || preset.title;
  const body = customBody || preset.body;

  const toast = document.createElement('article');
  toast.className = 'toast';
  toast.dataset.kind = kind;

  const copy = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = title;
  const p = document.createElement('p');
  p.textContent = body;
  copy.append(strong, p);

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'btn-outline btn-xs';
  dismiss.setAttribute('aria-label', `Dismiss ${title}`);
  dismiss.textContent = '×';
  dismiss.addEventListener('click', () => removeToast(id));

  toast.append(copy, dismiss);
  els.toastRegion.append(toast);

  const entry = {
    id,
    node: toast,
    timer: setTimeout(() => removeToast(id), 4500),
  };

  // Pause auto-dismiss while hovered or focused
  toast.addEventListener('pointerenter', () => clearTimeout(entry.timer));
  toast.addEventListener('focusin', () => clearTimeout(entry.timer));
  toast.addEventListener('pointerleave', () => {
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => removeToast(id), 2500);
  });

  state.toasts.push(entry);
  els.toastCountReadout.textContent = String(state.toasts.length);
}

function describeFocusedElement() {
  const active = document.activeElement;
  if (!active || active === document.body) return 'body';
  const tag = active.tagName.toLowerCase();
  const id = active.id ? `#${active.id}` : '';
  return `${tag}${id}`;
}

function setupModalFocusRestore(dialog, trigger) {
  dialog.addEventListener('close', () => {
    const val = dialog.returnValue || 'dismissed';
    els.returnValueReadout.textContent = `${dialog.id} → "${val}"`;
    logOverlay(`Dialog #${dialog.id} closed (${val})`);
    trigger.focus();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close('backdrop');
    }
  });
}

function init() {
  setTheme(state.theme);
  renderItems();

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  document.addEventListener('focusin', () => {
    els.activeFocusReadout.textContent = describeFocusedElement();
  });

  els.openFormDialog.addEventListener('click', () => {
    els.titleError.textContent = '';
    els.createItemForm.reset();
    els.formDialog.showModal();
    logOverlay('Opened #form-dialog');
  });

  els.createItemForm.addEventListener('submit', (event) => {
    const submitter = event.submitter;
    if (submitter?.value === 'cancel') return;

    const title = els.titleInput.value.trim();
    if (title.length < 2) {
      event.preventDefault();
      els.titleError.textContent = 'Enter at least 2 characters for the item name.';
      els.titleInput.focus();
      return;
    }

    const env = String(new FormData(els.createItemForm).get('env') || 'Production');
    state.items.unshift({ id: `i-${Date.now()}`, title, env });
    renderItems();
    pushToast('success', 'Item Created', `Added "${title}" (${env}).`);
  });

  els.openConfirmDialog.addEventListener('click', () => {
    els.confirmDialog.showModal();
    logOverlay('Opened #confirm-dialog');
  });

  els.confirmDialog.addEventListener('close', () => {
    if (els.confirmDialog.returnValue === 'delete-confirmed') {
      state.items = [];
      renderItems();
      pushToast('warning', 'List Cleared', 'All items removed from demo list.');
    }
  });

  setupModalFocusRestore(els.formDialog, els.openFormDialog);
  setupModalFocusRestore(els.confirmDialog, els.openConfirmDialog);

  els.openNonmodalDialog.addEventListener('click', () => {
    if (!els.nonmodalDialog.open) {
      els.nonmodalDialog.show();
      logOverlay('Opened non-modal #nonmodal-dialog');
    }
  });

  els.closeNonmodalBtn.addEventListener('click', () => {
    els.nonmodalDialog.close('manual-close');
    els.openNonmodalDialog.focus();
  });

  // Keyboard arrow navigation inside Popover menu
  els.actionsPopover.addEventListener('toggle', (event) => {
    logOverlay(`Popover #actions-popover ${event.newState}`);
    if (event.newState === 'open') {
      const firstItem = els.actionsPopover.querySelector('.menu-item-btn');
      firstItem?.focus();
    }
  });

  els.actionsPopover.addEventListener('keydown', (event) => {
    const items = Array.from(els.actionsPopover.querySelectorAll('.menu-item-btn'));
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Escape') {
      els.menuPopoverBtn.focus();
    }
  });

  els.actionsPopover.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    pushToast('info', 'Menu Action', `Triggered: ${btn.dataset.action}`);
    els.actionsPopover.hidePopover();
    els.menuPopoverBtn.focus();
  });

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-toast-kind]');
    if (trigger) {
      pushToast(trigger.dataset.toastKind || 'info');
    }
  });

  els.clearToastsBtn.addEventListener('click', () => {
    for (const entry of [...state.toasts]) removeToast(entry.id);
    logOverlay('Cleared toast queue');
  });
}

init();
