const STORAGE_DRAFT = 'stratum-wizard-draft';
const THEME_CYCLE = ['system', 'light', 'dark'];
const STEP_TITLES = [
  'Step 1 of 4 — Account Owner',
  'Step 2 of 4 — Workspace Setup',
  'Step 3 of 4 — Plan & Add-Ons',
  'Step 4 of 4 — Review & Confirm',
];
const PLAN_PRICES = {
  starter: 0,
  pro: 29,
  scale: 79,
};

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  currentStep: 0,
  highestValidated: -1,
  simulateError: false,
};

const els = {
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  autosaveStatus: document.getElementById('autosave-status'),
  clearDraftBtn: document.getElementById('clear-draft-btn'),
  wizardTitle: document.getElementById('wizard-title'),
  stepFraction: document.getElementById('step-fraction'),
  wizardProgress: document.getElementById('wizard-progress'),
  stepperButtons: Array.from(document.querySelectorAll('[data-step-nav]')),
  form: document.getElementById('wizard-form'),
  steps: Array.from(document.querySelectorAll('.wizard-step')),
  slugInput: document.getElementById('workspace-slug'),
  slugPreview: document.getElementById('slug-preview'),
  estimateTotal: document.getElementById('estimate-total'),
  reviewSections: document.getElementById('review-sections'),
  acceptTerms: document.getElementById('accept-terms'),
  simulateErrorBtn: document.getElementById('simulate-error-btn'),
  submitStatus: document.getElementById('submit-status'),
  prevStepBtn: document.getElementById('prev-step-btn'),
  nextStepBtn: document.getElementById('next-step-btn'),
  submitBtn: document.getElementById('submit-btn'),
  wizardNav: document.getElementById('wizard-nav'),
  completionPanel: document.getElementById('completion-panel'),
  completeSummary: document.getElementById('complete-summary'),
  restartWizardBtn: document.getElementById('restart-wizard-btn'),
};

function debounce(fn, wait = 200) {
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
    localStorage.setItem('wizard-theme', theme);
  } catch {
    // Ignore storage issues.
  }
}

function collectFormValues() {
  const fd = new FormData(els.form);
  return {
    fullName: String(fd.get('fullName') || ''),
    workEmail: String(fd.get('workEmail') || ''),
    role: String(fd.get('role') || ''),
    orgName: String(fd.get('orgName') || ''),
    slug: String(fd.get('slug') || ''),
    region: String(fd.get('region') || 'us-east'),
    teamSize: String(fd.get('teamSize') || '1-5'),
    plan: String(fd.get('plan') || 'starter'),
    addonAudit: fd.has('addonAudit'),
    addonSso: fd.has('addonSso'),
    addonEdge: fd.has('addonEdge'),
  };
}

function saveDraft() {
  const payload = {
    currentStep: state.currentStep,
    highestValidated: state.highestValidated,
    values: collectFormValues(),
  };
  try {
    localStorage.setItem(STORAGE_DRAFT, JSON.stringify(payload));
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    els.autosaveStatus.textContent = `Draft saved ${time}`;
  } catch {
    els.autosaveStatus.textContent = 'Autosave unavailable';
  }
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFT);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const v = parsed.values || {};

    if (v.fullName) els.form.elements.fullName.value = v.fullName;
    if (v.workEmail) els.form.elements.workEmail.value = v.workEmail;
    if (v.role) els.form.elements.role.value = v.role;
    if (v.orgName) els.form.elements.orgName.value = v.orgName;
    if (v.slug) els.form.elements.slug.value = v.slug;
    if (v.region) els.form.elements.region.value = v.region;
    if (v.teamSize) els.form.elements.teamSize.value = v.teamSize;
    if (v.plan) {
      const radio = els.form.querySelector(`input[name="plan"][value="${v.plan}"]`);
      if (radio) radio.checked = true;
    }
    els.form.elements.addonAudit.checked = Boolean(v.addonAudit);
    els.form.elements.addonSso.checked = Boolean(v.addonSso);
    els.form.elements.addonEdge.checked = Boolean(v.addonEdge);

    if (typeof parsed.highestValidated === 'number') {
      state.highestValidated = parsed.highestValidated;
    }
    if (typeof parsed.currentStep === 'number' && parsed.currentStep >= 0 && parsed.currentStep <= 3) {
      state.currentStep = parsed.currentStep;
    }
    els.autosaveStatus.textContent = 'Restored saved draft';
  } catch {
    // Ignore malformed saved state.
  }
}

function getErrorText(field) {
  if (field.validity.valid) return '';
  if (field.validity.valueMissing) return 'This field is required.';
  if (field.validity.typeMismatch) return 'Enter a valid email address.';
  if (field.validity.tooShort) return `Must be at least ${field.minLength} characters.`;
  if (field.validity.patternMismatch) return 'Use 3–32 lowercase letters, numbers, or hyphens.';
  return 'Please verify this value.';
}

function validateField(field) {
  const errEl = document.getElementById(`err-${field.name}`);
  const message = getErrorText(field);
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errEl) errEl.textContent = message;
  return !message;
}

function validateStep(stepIndex) {
  const fieldset = els.steps[stepIndex];
  if (!fieldset) return true;

  if (stepIndex === 3) {
    const termsErr = document.getElementById('err-terms');
    const valid = els.acceptTerms.checked;
    termsErr.textContent = valid ? '' : 'Please confirm the workspace summary before creating.';
    if (!valid) els.acceptTerms.focus();
    return valid;
  }

  const controls = Array.from(fieldset.querySelectorAll('input, select')).filter((el) => el.required);
  const results = controls.map(validateField);
  const firstInvalid = controls.find((_, i) => !results[i]);
  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  return true;
}

function computeMonthlyEstimate(values) {
  let total = PLAN_PRICES[values.plan] ?? 0;
  if (values.addonAudit) total += 15;
  if (values.addonSso) total += 25;
  if (values.addonEdge) total += 10;
  return total;
}

function updateEstimateAndSlug() {
  const values = collectFormValues();
  const slug = values.slug.trim() || 'your-team';
  els.slugPreview.textContent = `https://${slug}.stratum.example`;
  els.estimateTotal.textContent = `$${computeMonthlyEstimate(values)} / month`;
}

function renderReviewSummary() {
  const v = collectFormValues();
  const total = computeMonthlyEstimate(v);
  const addons = [
    v.addonAudit ? 'Audit Logs' : null,
    v.addonSso ? 'SAML SSO' : null,
    v.addonEdge ? 'Edge Cache' : null,
  ].filter(Boolean);

  const sections = [
    {
      title: '1. Account Owner',
      editStep: 0,
      rows: [
        ['Full Name', v.fullName || '—'],
        ['Work Email', v.workEmail || '—'],
        ['Role', v.role || '—'],
      ],
    },
    {
      title: '2. Workspace',
      editStep: 1,
      rows: [
        ['Organization', v.orgName || '—'],
        ['URL', `https://${v.slug || 'your-team'}.stratum.example`],
        ['Region & Size', `${v.region} · ${v.teamSize}`],
      ],
    },
    {
      title: '3. Plan & Billing',
      editStep: 2,
      rows: [
        ['Selected Plan', v.plan.toUpperCase()],
        ['Add-ons', addons.length > 0 ? addons.join(', ') : 'None'],
        ['Estimated Total', `$${total} / month`],
      ],
    },
  ];

  els.reviewSections.replaceChildren(
    ...sections.map((section) => {
      const block = document.createElement('section');
      block.className = 'review-block';

      const head = document.createElement('div');
      head.className = 'row-between';
      const h3 = document.createElement('h3');
      h3.textContent = section.title;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-outline btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => goToStep(section.editStep));
      head.append(h3, editBtn);

      const dl = document.createElement('dl');
      for (const [label, val] of section.rows) {
        const wrap = document.createElement('div');
        const dt = document.createElement('dt');
        dt.textContent = label;
        const dd = document.createElement('dd');
        dd.textContent = val;
        wrap.append(dt, dd);
        dl.append(wrap);
      }

      block.append(head, dl);
      return block;
    })
  );
}

function goToStep(index) {
  state.currentStep = index;

  els.steps.forEach((fieldset, idx) => {
    fieldset.hidden = idx !== index;
  });

  els.stepperButtons.forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === index);
    btn.classList.toggle('is-complete', idx <= state.highestValidated && idx !== index);
    if (idx === index) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });

  const pct = Math.round(((index + 1) / els.steps.length) * 100);
  els.wizardTitle.textContent = STEP_TITLES[index];
  els.stepFraction.textContent = `${pct}% complete`;
  els.wizardProgress.value = index + 1;

  els.prevStepBtn.hidden = index === 0;
  els.nextStepBtn.hidden = index === els.steps.length - 1;
  els.submitBtn.hidden = index !== els.steps.length - 1;
  els.submitStatus.hidden = true;

  if (index === 3) renderReviewSummary();
  saveDraft();
}

function init() {
  setTheme(state.theme);
  loadDraft();
  updateEstimateAndSlug();
  goToStep(state.currentStep);

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  els.nextStepBtn.addEventListener('click', () => {
    if (!validateStep(state.currentStep)) return;
    state.highestValidated = Math.max(state.highestValidated, state.currentStep);
    goToStep(state.currentStep + 1);
  });

  els.prevStepBtn.addEventListener('click', () => {
    goToStep(Math.max(0, state.currentStep - 1));
  });

  for (const btn of els.stepperButtons) {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.stepNav);
      if (target <= state.currentStep || target <= state.highestValidated + 1) {
        if (target > state.currentStep && !validateStep(state.currentStep)) return;
        goToStep(target);
      }
    });
  }

  const debouncedSave = debounce(saveDraft, 220);
  els.form.addEventListener('input', (event) => {
    if (event.target.getAttribute('aria-invalid') === 'true') {
      validateField(event.target);
    }
    updateEstimateAndSlug();
    debouncedSave();
  });

  els.form.addEventListener('change', () => {
    updateEstimateAndSlug();
    saveDraft();
  });

  els.simulateErrorBtn.addEventListener('click', () => {
    state.simulateError = !state.simulateError;
    els.simulateErrorBtn.textContent = state.simulateError
      ? 'Simulate Server Error: ON'
      : 'Simulate Server Error: OFF';
  });

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateStep(3)) return;

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = 'Provisioning...';
    els.submitStatus.hidden = true;

    await new Promise((resolve) => setTimeout(resolve, 650));

    if (state.simulateError) {
      els.submitStatus.textContent = 'Provisioning failed (simulated API timeout). Your draft is safe—please retry.';
      els.submitStatus.hidden = false;
      els.submitBtn.disabled = false;
      els.submitBtn.textContent = 'Create Workspace';
      return;
    }

    const v = collectFormValues();
    els.form.hidden = true;
    els.completionPanel.hidden = false;
    els.completeSummary.textContent = `${v.orgName} (https://${v.slug}.stratum.example) is provisioned on the ${v.plan.toUpperCase()} plan for ${v.fullName}.`;

    try {
      localStorage.removeItem(STORAGE_DRAFT);
      els.autosaveStatus.textContent = 'Submitted & draft cleared';
    } catch {
      // Ignore storage errors.
    }

    els.submitBtn.disabled = false;
    els.submitBtn.textContent = 'Create Workspace';
  });

  const resetAll = () => {
    try {
      localStorage.removeItem(STORAGE_DRAFT);
    } catch {
      // Ignore storage errors.
    }
    els.form.reset();
    els.form.hidden = false;
    els.completionPanel.hidden = true;
    state.highestValidated = -1;
    for (const err of els.form.querySelectorAll('.field-err')) err.textContent = '';
    for (const ctrl of els.form.querySelectorAll('[aria-invalid]')) ctrl.removeAttribute('aria-invalid');
    updateEstimateAndSlug();
    goToStep(0);
    els.autosaveStatus.textContent = 'Draft cleared';
  };

  els.clearDraftBtn.addEventListener('click', resetAll);
  els.restartWizardBtn.addEventListener('click', resetAll);
}

init();
