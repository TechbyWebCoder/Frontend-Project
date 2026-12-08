const CHAPTERS = [
  {
    title: 'Bind the Timeline',
    code: 'animation-timeline: scroll(root);',
    offset: 301.59,
  },
  {
    title: 'Scope to Viewport Entry',
    code: 'animation-timeline: view();',
    offset: 201.06,
  },
  {
    title: 'Tune Animation Range',
    code: 'animation-range: entry 0% cover 30%;',
    offset: 100.53,
  },
  {
    title: 'Guard Motion Preferences',
    code: '@media (prefers-reduced-motion: reduce)',
    offset: 0,
  },
];

const THEME_CYCLE = ['system', 'light', 'dark'];

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  calmPreview: false,
};

const els = {
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  supportBadge: document.getElementById('support-badge'),
  motionBadge: document.getElementById('motion-badge'),
  toggleCalmBtn: document.getElementById('toggle-calm-btn'),
  scrollPct: document.getElementById('scroll-pct'),
  revealCards: Array.from(document.querySelectorAll('.reveal-card')),
  chapterCards: Array.from(document.querySelectorAll('.chapter-card')),
  stageKicker: document.getElementById('stage-kicker'),
  stageHeading: document.getElementById('stage-heading'),
  stageRing: document.getElementById('stage-ring'),
  stageNum: document.getElementById('stage-num'),
  stageCode: document.getElementById('stage-code'),
  inlineTrack: document.getElementById('inline-track'),
  railPrev: document.getElementById('rail-prev'),
  railNext: document.getElementById('rail-next'),
};

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeLabel.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('scroll-motion-theme', theme);
  } catch {
    // Ignore storage issues.
  }
}

function updateScrollTelemetry() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  document.documentElement.style.setProperty('--scroll-progress', ratio.toFixed(4));
  els.scrollPct.textContent = `${Math.round(ratio * 100)}%`;
}

function updateStage(chapterIndex) {
  const chapter = CHAPTERS[chapterIndex] || CHAPTERS[0];
  els.stageKicker.textContent = `Active Phase ${chapterIndex + 1} / ${CHAPTERS.length}`;
  els.stageHeading.textContent = chapter.title;
  els.stageRing.setAttribute('stroke-dashoffset', String(chapter.offset));
  els.stageNum.textContent = String(chapterIndex + 1).padStart(2, '0');
  const code = document.createElement('code');
  code.textContent = chapter.code;
  els.stageCode.replaceChildren(code);

  for (const card of els.chapterCards) {
    card.classList.toggle('is-active', Number(card.dataset.chapter) === chapterIndex);
  }
}

function setupScrollFallbacksAndObservers() {
  const supportsTimeline = CSS.supports('animation-timeline: view()');
  els.supportBadge.textContent = supportsTimeline
    ? 'Native CSS animation-timeline: Supported'
    : 'Using IntersectionObserver Fallback';

  if (!supportsTimeline) {
    document.documentElement.classList.add('uses-io-fallback');
    const revealObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );
    for (const card of els.revealCards) revealObs.observe(card);
  }

  // Sticky scrollytelling chapter observer
  const chapterObs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          updateStage(Number(entry.target.dataset.chapter || 0));
        }
      }
    },
    { rootMargin: '-35% 0px -45% 0px', threshold: 0.2 }
  );
  for (const card of els.chapterCards) chapterObs.observe(card);

  // Scroll percentage readout (and fallback for progress bar)
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateScrollTelemetry();
        ticking = false;
      });
    },
    { passive: true }
  );
  updateScrollTelemetry();
}

function init() {
  setTheme(state.theme);
  updateStage(0);
  setupScrollFallbacksAndObservers();

  const osReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncMotionBadge = () => {
    const active = state.calmPreview || osReduced.matches;
    document.documentElement.dataset.motion = active ? 'reduced' : 'normal';
    els.motionBadge.textContent = active ? 'Motion: Reduced' : 'Motion: Full';
  };
  syncMotionBadge();
  osReduced.addEventListener('change', syncMotionBadge);

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  els.toggleCalmBtn.addEventListener('click', () => {
    state.calmPreview = !state.calmPreview;
    els.toggleCalmBtn.setAttribute('aria-pressed', String(state.calmPreview));
    els.toggleCalmBtn.textContent = state.calmPreview
      ? 'Reduced Motion Simulation: ON'
      : 'Simulate Reduced Motion';
    syncMotionBadge();
  });

  els.railPrev.addEventListener('click', () => {
    els.inlineTrack.scrollBy({ left: -300, behavior: state.calmPreview ? 'auto' : 'smooth' });
  });

  els.railNext.addEventListener('click', () => {
    els.inlineTrack.scrollBy({ left: 300, behavior: state.calmPreview ? 'auto' : 'smooth' });
  });
}

init();
