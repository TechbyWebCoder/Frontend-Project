const PROJECTS = [
  {
    id: 'pulse-design-tokens',
    title: 'Pulse Design Token Engine',
    category: 'design-systems',
    categoryLabel: 'Design Systems',
    year: '2026',
    impact: '-48% UI regressions',
    summary: 'Multi-brand semantic CSS token architecture powered by light-dark() and OKLCH contrast ramps.',
    architecture: 'Automated contrast assertions generate CSS custom property layers for 4 product surfaces with zero runtime JS overhead.',
    impactDetail: 'Cut theme maintenance effort in half and achieved 100% WCAG AA contrast compliance across 90 components.',
    tags: ['CSS Tokens', 'OKLCH', 'WCAG AA', 'Custom Elements'],
    motif: 'grid',
  },
  {
    id: 'northstar-telemetry-ui',
    title: 'Northstar Edge Telemetry Console',
    category: 'performance',
    categoryLabel: 'Performance',
    year: '2026',
    impact: '42ms INP',
    summary: 'Real-time streaming observability workbench rendering 10k telemetry points smoothly in vanilla Canvas and SVG.',
    architecture: 'Uses worker-backed aggregation, requestAnimationFrame batching, and CSS container queries for adaptive density.',
    impactDetail: 'Reduced Interaction to Next Paint from 180ms to 42ms and lowered initial JavaScript payload by 62%.',
    tags: ['Web Workers', 'Canvas', 'Container Queries', 'INP'],
    motif: 'wave',
  },
  {
    id: 'civic-transit-explorer',
    title: 'Civic Transit Accessibility Map',
    category: 'web-apps',
    categoryLabel: 'Web Apps',
    year: '2025',
    impact: '99 Lighthouse',
    summary: 'Keyboard-navigable route planner with offline schedule caching and high-contrast station status feeds.',
    architecture: 'Progressive enhancement baseline with IndexedDB offline timetables and native dialog route details.',
    impactDetail: 'Adopted by 120k weekly riders with full screen-reader parity across mobile and desktop.',
    tags: ['IndexedDB', 'Semantic HTML', 'ARIA', 'Offline-First'],
    motif: 'nodes',
  },
  {
    id: 'canopy-component-kit',
    title: 'Canopy Native Components Kit',
    category: 'design-systems',
    categoryLabel: 'Design Systems',
    year: '2025',
    impact: '14 teams adopted',
    summary: 'Zero-dependency Web Components library wrapping native dialog, popover, and form-associated controls.',
    architecture: 'Shadow DOM encapsulation paired with CSS Shadow Parts and Constructable Stylesheets.',
    impactDetail: 'Eliminated framework lock-in across 14 product teams while keeping gzipped core under 9 KB.',
    tags: ['Web Components', 'Shadow DOM', 'Popover API', 'ES Modules'],
    motif: 'blocks',
  },
  {
    id: 'atlas-media-editor',
    title: 'Atlas Browser Media Trimmer',
    category: 'web-apps',
    categoryLabel: 'Web Apps',
    year: '2025',
    impact: '0 server uploads',
    summary: 'Client-side waveform audio and image inspector using Web Audio API and offscreen canvas pipelines.',
    architecture: 'Streams local blobs cleanly in memory with deterministic cleanup and reduced-motion friendly scrubbers.',
    impactDetail: 'Saved 1.8 TB/month in media upload bandwidth while making previews instantaneous.',
    tags: ['Web Audio API', 'Canvas', 'File API', 'ES2024'],
    motif: 'wave',
  },
  {
    id: 'lighthouse-budget-guard',
    title: 'Vitals Budget Profiler',
    category: 'performance',
    categoryLabel: 'Performance',
    year: '2024',
    impact: '0.00 CLS',
    summary: 'Interactive layout-shift and asset-weight visualizer helping engineering squads spot render bottlenecks early.',
    architecture: 'Parses PerformanceObserver entries into flame-strip timelines with instant regression diffing.',
    impactDetail: 'Helped 6 core checkout pages eliminate cumulative layout shift prior to holiday traffic peaks.',
    tags: ['Performance API', 'SVG Charts', 'Zero CLS', 'Diagnostics'],
    motif: 'grid',
  },
];

const THEME_CYCLE = ['system', 'light', 'dark'];
const THEME_LABELS = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const state = {
  category: 'all',
  query: '',
  theme: document.documentElement.dataset.theme || 'system',
  simulateError: false,
};

const els = {
  themeToggle: document.getElementById('theme-toggle'),
  themeLabel: document.getElementById('theme-label'),
  menuToggle: document.getElementById('menu-toggle'),
  mobileDrawer: document.getElementById('mobile-drawer'),
  drawerClose: document.getElementById('drawer-close'),
  drawerLinks: document.getElementById('drawer-links'),
  navLinks: Array.from(document.querySelectorAll('.nav-link')),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  copyFeedback: document.getElementById('copy-feedback'),
  projectSearch: document.getElementById('project-search'),
  filterButtons: Array.from(document.querySelectorAll('.filter-btn')),
  resultsSummary: document.getElementById('results-summary'),
  projectsGrid: document.getElementById('projects-grid'),
  projectsEmpty: document.getElementById('projects-empty'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  caseDialog: document.getElementById('case-dialog'),
  dialogClose: document.getElementById('dialog-close'),
  dialogCategory: document.getElementById('dialog-category'),
  dialogTitle: document.getElementById('dialog-title'),
  dialogSummary: document.getElementById('dialog-summary'),
  dialogArchitecture: document.getElementById('dialog-architecture'),
  dialogImpact: document.getElementById('dialog-impact'),
  dialogTags: document.getElementById('dialog-tags'),
  contactForm: document.getElementById('contact-form'),
  contactMessage: document.getElementById('contact-message'),
  messageCount: document.getElementById('message-count'),
  submitBtn: document.getElementById('submit-btn'),
  simulateErrorBtn: document.getElementById('simulate-error-btn'),
  formStatus: document.getElementById('form-status'),
  currentYear: document.getElementById('current-year'),
};

function debounce(fn, delay = 180) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}

function applyTheme(nextTheme) {
  state.theme = nextTheme;
  document.documentElement.dataset.theme = nextTheme;
  els.themeLabel.textContent = THEME_LABELS[nextTheme];
  els.themeToggle.setAttribute(
    'aria-label',
    `Cycle color theme (current: ${nextTheme})`
  );
  try {
    localStorage.setItem('portfolio-theme', nextTheme);
  } catch {
    // Ignore storage write errors in restricted browsing contexts.
  }
}

function createSvgMotif(motif) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 240 120');
  svg.setAttribute('width', '240');
  svg.setAttribute('height', '120');
  svg.setAttribute('aria-hidden', 'true');

  if (motif === 'wave') {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M10 85 Q 50 20, 95 65 T 180 55 T 230 35');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '4');
    path.setAttribute('stroke-linecap', 'round');
    svg.append(path);
  } else if (motif === 'nodes') {
    const lines = [
      [40, 80, 115, 35],
      [115, 35, 195, 75],
      [40, 80, 195, 75],
    ];
    for (const [x1, y1, x2, y2] of lines) {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-opacity', '0.45');
      line.setAttribute('stroke-width', '2.5');
      svg.append(line);
    }
    for (const [cx, cy] of [[40, 80], [115, 35], [195, 75]]) {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', String(cx));
      circle.setAttribute('cy', String(cy));
      circle.setAttribute('r', '10');
      circle.setAttribute('fill', 'currentColor');
      svg.append(circle);
    }
  } else if (motif === 'blocks') {
    const rects = [
      [30, 26, 76, 68],
      [118, 26, 92, 30],
      [118, 64, 92, 30],
    ];
    for (const [x, y, w, h] of rects) {
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(w));
      rect.setAttribute('height', String(h));
      rect.setAttribute('rx', '8');
      rect.setAttribute('fill', 'currentColor');
      rect.setAttribute('fill-opacity', '0.28');
      rect.setAttribute('stroke', 'currentColor');
      rect.setAttribute('stroke-width', '2');
      svg.append(rect);
    }
  } else {
    for (let col = 0; col < 4; col += 1) {
      for (let row = 0; row < 2; row += 1) {
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(28 + col * 48));
        rect.setAttribute('y', String(24 + row * 40));
        rect.setAttribute('width', '38');
        rect.setAttribute('height', '30');
        rect.setAttribute('rx', '6');
        rect.setAttribute('fill', 'currentColor');
        rect.setAttribute('fill-opacity', (col + row) % 2 === 0 ? '0.45' : '0.18');
        svg.append(rect);
      }
    }
  }
  return svg;
}

function createProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'project-card';

  const cover = document.createElement('div');
  cover.className = 'project-cover';
  cover.append(createSvgMotif(project.motif));

  const body = document.createElement('div');
  body.className = 'project-body';

  const meta = document.createElement('div');
  meta.className = 'project-meta';
  const catSpan = document.createElement('span');
  catSpan.textContent = `${project.categoryLabel} · ${project.year}`;
  const impactSpan = document.createElement('span');
  impactSpan.className = 'project-impact';
  impactSpan.textContent = project.impact;
  meta.append(catSpan, impactSpan);

  const title = document.createElement('h3');
  title.textContent = project.title;

  const desc = document.createElement('p');
  desc.className = 'project-desc';
  desc.textContent = project.summary;

  const tagList = document.createElement('ul');
  tagList.className = 'tag-list';
  for (const tag of project.tags) {
    const li = document.createElement('li');
    li.className = 'tag';
    li.textContent = tag;
    tagList.append(li);
  }

  const actions = document.createElement('div');
  actions.className = 'project-actions';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-secondary';
  btn.dataset.projectId = project.id;
  btn.textContent = 'Read Case Study';
  actions.append(btn);

  body.append(meta, title, desc, tagList, actions);
  card.append(cover, body);
  return card;
}

function renderProjects() {
  const normalized = state.query.trim().toLowerCase();
  const filtered = PROJECTS.filter((item) => {
    const matchesCategory = state.category === 'all' || item.category === state.category;
    const searchable = `${item.title} ${item.summary} ${item.tags.join(' ')}`.toLowerCase();
    const matchesQuery = normalized === '' || searchable.includes(normalized);
    return matchesCategory && matchesQuery;
  });

  const draw = () => {
    els.projectsGrid.replaceChildren(...filtered.map(createProjectCard));
    els.projectsEmpty.hidden = filtered.length > 0;
    els.resultsSummary.textContent = `Showing ${filtered.length} of ${PROJECTS.length} projects`;
  };

  if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(draw);
  } else {
    draw();
  }
}

function openCaseStudy(projectId) {
  const project = PROJECTS.find((item) => item.id === projectId);
  if (!project) return;

  els.dialogCategory.textContent = `${project.categoryLabel} · ${project.year}`;
  els.dialogTitle.textContent = project.title;
  els.dialogSummary.textContent = project.summary;
  els.dialogArchitecture.textContent = project.architecture;
  els.dialogImpact.textContent = project.impactDetail;

  els.dialogTags.replaceChildren(
    ...project.tags.map((tag) => {
      const li = document.createElement('li');
      li.className = 'tag';
      li.textContent = tag;
      return li;
    })
  );

  els.caseDialog.showModal();
}

function getFieldError(field) {
  if (field.validity.valid) return '';
  if (field.validity.valueMissing) return 'This field is required.';
  if (field.validity.typeMismatch && field.type === 'email') {
    return 'Please enter a valid email address.';
  }
  if (field.validity.tooShort) {
    return `Please write at least ${field.minLength} characters.`;
  }
  return 'Please check this value.';
}

function validateField(field) {
  const errorId = field.getAttribute('aria-describedby');
  const errorEl = errorId ? document.getElementById(errorId) : null;
  const message = getFieldError(field);

  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errorEl) errorEl.textContent = message;
  return !message;
}

function setupScrollSpy() {
  const sections = ['about', 'work', 'skills', 'experience', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const activeHref = `#${entry.target.id}`;
        for (const link of els.navLinks) {
          if (link.getAttribute('href') === activeHref) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      }
    },
    { rootMargin: '-35% 0px -55% 0px' }
  );

  for (const section of sections) observer.observe(section);
}

function initEvents() {
  applyTheme(state.theme);

  els.themeToggle.addEventListener('click', () => {
    const nextIndex = (THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length;
    applyTheme(THEME_CYCLE[nextIndex]);
  });

  els.menuToggle.addEventListener('click', () => {
    els.menuToggle.setAttribute('aria-expanded', 'true');
    els.mobileDrawer.showModal();
  });

  const closeDrawer = () => {
    els.mobileDrawer.close();
    els.menuToggle.setAttribute('aria-expanded', 'false');
  };

  els.drawerClose.addEventListener('click', closeDrawer);
  els.drawerLinks.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeDrawer();
  });
  els.mobileDrawer.addEventListener('close', () => {
    els.menuToggle.setAttribute('aria-expanded', 'false');
  });

  els.copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('aarav.sen@example.dev');
      els.copyFeedback.textContent = 'Copied to clipboard.';
    } catch {
      els.copyFeedback.textContent = 'Email: aarav.sen@example.dev';
    }
    setTimeout(() => {
      els.copyFeedback.textContent = '';
    }, 2800);
  });

  for (const btn of els.filterButtons) {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.category || 'all';
      for (const item of els.filterButtons) {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      }
      renderProjects();
    });
  }

  els.projectSearch.addEventListener(
    'input',
    debounce((event) => {
      state.query = event.target.value;
      renderProjects();
    }, 180)
  );

  els.resetFiltersBtn.addEventListener('click', () => {
    state.category = 'all';
    state.query = '';
    els.projectSearch.value = '';
    for (const btn of els.filterButtons) {
      const active = btn.dataset.category === 'all';
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    renderProjects();
  });

  els.projectsGrid.addEventListener('click', (event) => {
    const trigger = event.target.closest('button[data-project-id]');
    if (trigger?.dataset.projectId) {
      openCaseStudy(trigger.dataset.projectId);
    }
  });

  els.dialogClose.addEventListener('click', () => els.caseDialog.close());
  els.caseDialog.addEventListener('click', (event) => {
    if (event.target === els.caseDialog) els.caseDialog.close();
  });

  const fields = Array.from(els.contactForm.querySelectorAll('input, select, textarea'));
  for (const field of fields) {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validateField(field);
    });
  }

  els.contactMessage.addEventListener('input', () => {
    els.messageCount.textContent = `${els.contactMessage.value.length} / 500`;
  });

  els.simulateErrorBtn.addEventListener('click', () => {
    state.simulateError = !state.simulateError;
    els.simulateErrorBtn.textContent = state.simulateError
      ? 'Error Simulation: ON'
      : 'Simulate Delivery Error';
  });

  els.contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const results = fields.map(validateField);
    const firstInvalid = fields.find((_, index) => !results[index]);
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = 'Sending...';
    els.formStatus.hidden = true;
    els.formStatus.className = 'form-banner';

    await new Promise((resolve) => setTimeout(resolve, 650));

    if (state.simulateError) {
      els.formStatus.textContent = 'Delivery failed (simulated offline endpoint). Please retry or copy the direct email above.';
      els.formStatus.classList.add('is-error');
      els.formStatus.hidden = false;
    } else {
      const formData = new FormData(els.contactForm);
      const sender = String(formData.get('name') || 'there');
      els.formStatus.textContent = `Thanks, ${sender}! Your inquiry is validated and ready for delivery.`;
      els.formStatus.classList.add('is-success');
      els.formStatus.hidden = false;
      els.contactForm.reset();
      els.messageCount.textContent = '0 / 500';
      for (const field of fields) field.removeAttribute('aria-invalid');
    }

    els.submitBtn.disabled = false;
    els.submitBtn.textContent = 'Send Message';
  });
}

els.currentYear.textContent = String(new Date().getFullYear());
renderProjects();
setupScrollSpy();
initEvents();
