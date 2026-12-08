const METRICS = {
  inp: {
    title: 'Interaction to Next Paint (p75)',
    badge: 'Healthy · 38ms',
    summary: '96% of sessions respond under 50ms after enabling async chunk splitting on checkout routes.',
    points: [92, 84, 76, 62, 54, 44, 38],
  },
  lcp: {
    title: 'Largest Contentful Paint (p75)',
    badge: 'Fast · 0.9s',
    summary: 'Preloading hero SVG assets and inlining critical tokens kept p75 LCP below 1.0s globally.',
    points: [105, 96, 88, 74, 58, 49, 41],
  },
  cls: {
    title: 'Cumulative Layout Shift (p75)',
    badge: 'Stable · 0.002',
    summary: 'Explicit aspect ratios and zero late-injected banners eliminated visual layout shifts.',
    points: [75, 68, 52, 42, 34, 29, 25],
  },
};

const WORKFLOW_SNIPPETS = {
  capture: {
    filename: 'vitals-init.js',
    desc: 'Initialize PulseGrid with one tiny ES module import. No global namespace pollution or build plugins needed.',
    code: `import { observeVitals } from 'pulsegrid/beacon';

observeVitals({
  projectId: 'pg_live_984a',
  sampleRate: 1.0,
  attribution: ['inp', 'lcp', 'cls'],
});`,
  },
  diagnose: {
    filename: 'loaf-filter.json',
    desc: 'Automatic Long Animation Frame attribution ties slow clicks directly to component handlers and scripts.',
    code: `{
  "route": "/checkout",
  "metric": "INP",
  "p75Ms": 148,
  "culpritScript": "promo-coupon-modal.js",
  "recommendation": "Yield before recalculating tax grid"
}`,
  },
  alert: {
    filename: 'budget-policy.yml',
    desc: 'Enforce real-user performance budgets in CI and notify owners before regressions hit 100% traffic.',
    code: `budgets:
  - route: "/*"
    inp_p75_ms: 80
    lcp_p75_ms: 1400
    cls_p75: 0.05
    notify: ["#perf-alerts"]`,
  },
};

const FAQS = [
  {
    q: 'Does PulseGrid slow down my page or affect Core Web Vitals?',
    a: 'No. The entire telemetry module is 1.4 KB gzipped, loads asynchronously, and batches payloads through navigator.sendBeacon on page hide.',
  },
  {
    q: 'How does the monthly vs yearly billing discount work?',
    a: 'Switching to yearly billing applies a flat 20% discount across all paid tiers. You can change seats or cancel renewal anytime from workspace settings.',
  },
  {
    q: 'Do I need cookies or a consent banner to track performance?',
    a: 'PulseGrid stores zero cookies and hashes session identifiers ephemerally at the edge, making performance monitoring privacy-friendly out of the box.',
  },
  {
    q: 'Can I monitor single-page apps and soft route transitions?',
    a: 'Yes. Route transitions via the Navigation API or History API are tracked automatically alongside initial document loads.',
  },
  {
    q: 'What happens if traffic spikes past my monthly event limit?',
    a: 'Ingestion never drops critical alerts. PulseGrid automatically applies adaptive reservoir sampling until your next cycle or limit upgrade.',
  },
];

const THEME_CYCLE = ['system', 'light', 'dark'];

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  yearly: false,
  workflowStep: 'capture',
  selectedTier: 'Growth',
  faqQuery: '',
};

const els = {
  themeCycle: document.getElementById('theme-cycle'),
  themeValue: document.getElementById('theme-value'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),
  mobileDialog: document.getElementById('mobile-nav-dialog'),
  mobileCloseBtn: document.getElementById('mobile-close-btn'),
  mobileLinks: document.getElementById('mobile-links'),
  metricTabs: Array.from(document.querySelectorAll('.metric-tab')),
  metricTitle: document.getElementById('metric-title'),
  metricBadge: document.getElementById('metric-badge'),
  metricSummary: document.getElementById('metric-summary'),
  vitalsArea: document.getElementById('vitals-area'),
  vitalsLine: document.getElementById('vitals-line'),
  stepButtons: Array.from(document.querySelectorAll('.step-btn')),
  workflowDesc: document.getElementById('workflow-desc'),
  codeFilename: document.getElementById('code-filename'),
  workflowCode: document.getElementById('workflow-code'),
  copyCodeBtn: document.getElementById('copy-code-btn'),
  copyCodeStatus: document.getElementById('copy-code-status'),
  billingSwitch: document.getElementById('billing-switch'),
  billingAnnouncement: document.getElementById('billing-announcement'),
  priceTargets: Array.from(document.querySelectorAll('[data-price-monthly]')),
  faqFilter: document.getElementById('faq-filter'),
  faqList: document.getElementById('faq-list'),
  faqEmpty: document.getElementById('faq-empty'),
  faqReset: document.getElementById('faq-reset'),
  newsletterForm: document.getElementById('newsletter-form'),
  newsletterEmail: document.getElementById('newsletter-email'),
  newsletterBtn: document.getElementById('newsletter-btn'),
  newsletterStatus: document.getElementById('newsletter-status'),
  trialDialog: document.getElementById('trial-dialog'),
  trialClose: document.getElementById('trial-close'),
  trialSummary: document.getElementById('trial-summary'),
  trialForm: document.getElementById('trial-form'),
  trialFeedback: document.getElementById('trial-feedback'),
  trialSubmit: document.getElementById('trial-submit'),
};

function debounce(fn, wait = 160) {
  let id = null;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), wait);
  };
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeValue.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeCycle.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('pulsegrid-theme', theme);
  } catch {
    // Ignore storage issues.
  }
}

function renderMetricChart(key) {
  const data = METRICS[key] || METRICS.inp;
  els.metricTitle.textContent = data.title;
  els.metricBadge.textContent = data.badge;
  els.metricSummary.textContent = data.summary;

  const coords = data.points.map((y, index) => {
    const x = 16 + index * 54;
    return [x, y];
  });

  const lineD = coords
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`)
    .join(' ');
  const areaD = `${lineD} L${coords[coords.length - 1][0]} 124 L${coords[0][0]} 124 Z`;

  els.vitalsLine.setAttribute('d', lineD);
  els.vitalsArea.setAttribute('d', areaD);
}

function renderWorkflowStep(stepKey) {
  state.workflowStep = stepKey;
  const item = WORKFLOW_SNIPPETS[stepKey] || WORKFLOW_SNIPPETS.capture;
  els.workflowDesc.textContent = item.desc;
  els.codeFilename.textContent = item.filename;
  els.workflowCode.textContent = item.code;
  els.copyCodeStatus.textContent = '';

  for (const btn of els.stepButtons) {
    const active = btn.dataset.step === stepKey;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
}

function updateBilling() {
  els.billingSwitch.setAttribute('aria-checked', String(state.yearly));
  for (const el of els.priceTargets) {
    const value = state.yearly ? el.dataset.priceYearly : el.dataset.priceMonthly;
    el.textContent = `$${value}`;
  }
  els.billingAnnouncement.textContent = state.yearly
    ? 'Showing yearly billing rates (20% discount applied).'
    : 'Showing monthly billing rates.';
}

function renderFaqs() {
  const query = state.faqQuery.trim().toLowerCase();
  const matches = FAQS.filter(
    (entry) =>
      query === '' ||
      entry.q.toLowerCase().includes(query) ||
      entry.a.toLowerCase().includes(query)
  );

  els.faqList.replaceChildren(
    ...matches.map((entry, idx) => {
      const details = document.createElement('details');
      details.className = 'faq-item';
      if (idx === 0 && query === '') details.open = true;

      const summary = document.createElement('summary');
      summary.textContent = entry.q;

      const answer = document.createElement('p');
      answer.textContent = entry.a;

      details.append(summary, answer);
      return details;
    })
  );

  els.faqEmpty.hidden = matches.length > 0;
}

function openTrialModal(tier) {
  state.selectedTier = tier;
  const cycleText = state.yearly ? 'Yearly (20% off)' : 'Monthly';
  els.trialSummary.textContent = `Selected plan: ${tier} · ${cycleText} billing.`;
  els.trialFeedback.textContent = '';
  els.trialFeedback.className = 'trial-feedback';
  els.trialDialog.showModal();
}

function init() {
  setTheme(state.theme);
  renderMetricChart('inp');
  renderWorkflowStep('capture');
  updateBilling();
  renderFaqs();

  els.themeCycle.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  els.mobileMenuBtn.addEventListener('click', () => {
    els.mobileMenuBtn.setAttribute('aria-expanded', 'true');
    els.mobileDialog.showModal();
  });

  const closeMobile = () => {
    els.mobileDialog.close();
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  };

  els.mobileCloseBtn.addEventListener('click', closeMobile);
  els.mobileLinks.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMobile();
  });
  els.mobileDialog.addEventListener('close', () => {
    els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  });

  for (const tab of els.metricTabs) {
    tab.addEventListener('click', () => {
      for (const item of els.metricTabs) {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      }
      renderMetricChart(tab.dataset.metric || 'inp');
    });
  }

  for (const btn of els.stepButtons) {
    btn.addEventListener('click', () => {
      renderWorkflowStep(btn.dataset.step || 'capture');
    });
  }

  els.copyCodeBtn.addEventListener('click', async () => {
    const snippet = els.workflowCode.textContent || '';
    try {
      await navigator.clipboard.writeText(snippet);
      els.copyCodeStatus.textContent = 'Snippet copied to clipboard.';
    } catch {
      els.copyCodeStatus.textContent = 'Clipboard blocked; select and copy the snippet manually.';
    }
  });

  els.billingSwitch.addEventListener('click', () => {
    state.yearly = !state.yearly;
    updateBilling();
  });

  els.faqFilter.addEventListener(
    'input',
    debounce((event) => {
      state.faqQuery = event.target.value;
      renderFaqs();
    }, 150)
  );

  els.faqReset.addEventListener('click', () => {
    state.faqQuery = '';
    els.faqFilter.value = '';
    renderFaqs();
  });

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-trial]');
    if (!trigger) return;
    if (els.mobileDialog.open) els.mobileDialog.close();
    openTrialModal(trigger.dataset.openTrial || 'Growth');
  });

  els.trialClose.addEventListener('click', () => els.trialDialog.close());
  els.trialDialog.addEventListener('click', (event) => {
    if (event.target === els.trialDialog) els.trialDialog.close();
  });

  els.trialForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!els.trialForm.checkValidity()) {
      els.trialFeedback.textContent = 'Please complete your name, valid email, and domain URL (including https://).';
      els.trialFeedback.className = 'trial-feedback is-error';
      els.trialForm.reportValidity();
      return;
    }

    els.trialSubmit.disabled = true;
    els.trialSubmit.textContent = 'Provisioning...';
    await new Promise((resolve) => setTimeout(resolve, 600));

    els.trialFeedback.textContent = `Workspace provisioned for ${state.selectedTier} plan! Check your inbox for your beacon key.`;
    els.trialFeedback.className = 'trial-feedback is-success';
    els.trialSubmit.disabled = false;
    els.trialSubmit.textContent = 'Create Workspace';
    els.trialForm.reset();
  });

  els.newsletterForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!els.newsletterEmail.checkValidity()) {
      els.newsletterStatus.textContent = 'Enter a valid work or personal email address.';
      els.newsletterStatus.className = 'newsletter-status is-error';
      els.newsletterEmail.focus();
      return;
    }

    els.newsletterBtn.disabled = true;
    els.newsletterBtn.textContent = 'Saving...';
    await new Promise((resolve) => setTimeout(resolve, 500));

    els.newsletterStatus.textContent = 'Subscribed! Next performance digest arrives Monday.';
    els.newsletterStatus.className = 'newsletter-status is-success';
    els.newsletterForm.reset();
    els.newsletterBtn.disabled = false;
    els.newsletterBtn.textContent = 'Subscribe';
  });
}

init();
