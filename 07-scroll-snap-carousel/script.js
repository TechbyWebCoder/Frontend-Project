const SLIDES = [
  {
    id: 'slide-1',
    kicker: '01 · Scroll Physics',
    title: 'Kinetic Grid Studio',
    desc: 'Native x-mandatory scroll snapping eliminates jittery JavaScript position timers on mobile touchscreens.',
    hueA: '#2563eb',
    hueB: '#06b6d4',
    shape: 'rings',
  },
  {
    id: 'slide-2',
    kicker: '02 · Responsive Rails',
    title: 'Fluid Multi-Card Viewports',
    desc: 'Switch between 1-up feature stages and multi-card discovery rails using a single grid-auto-columns rule.',
    hueA: '#059669',
    hueB: '#10b981',
    shape: 'bars',
  },
  {
    id: 'slide-3',
    kicker: '03 · Zero Layout Shift',
    title: 'Intrinsic Aspect Ratios',
    desc: 'Each artwork stage locks aspect-ratio upfront so indicators and thumbnails never jump during load.',
    hueA: '#7c3aed',
    hueB: '#ec4899',
    shape: 'waves',
  },
  {
    id: 'slide-4',
    kicker: '04 · Intersection Sync',
    title: 'Observer-Backed Pagination',
    desc: 'IntersectionObserver keeps pagination dots and active slide announcements synchronized on swipe or drag.',
    hueA: '#d97706',
    hueB: '#f59e0b',
    shape: 'grid',
  },
  {
    id: 'slide-5',
    kicker: '05 · Input Ergonomics',
    title: 'Keyboard & Pointer Parity',
    desc: 'Supports Left/Right/Home/End keys, trackpad momentum, touch swiping, and desktop mouse drag.',
    hueA: '#0f766e',
    hueB: '#14b8a6',
    shape: 'rings',
  },
  {
    id: 'slide-6',
    kicker: '06 · Calm Motion',
    title: 'Reduced-Motion Respect',
    desc: 'Auto-play pauses automatically on focus or pointer hover and honors prefers-reduced-motion settings.',
    hueA: '#be123c',
    hueB: '#fb7185',
    shape: 'waves',
  },
];

const THEME_CYCLE = ['system', 'light', 'dark'];

const state = {
  theme: document.documentElement.dataset.theme || 'system',
  activeIndex: 0,
  view: 'single',
  align: 'center',
  autoplay: false,
  autoplayTimer: null,
};

const els = {
  themeBtn: document.getElementById('theme-btn'),
  themeLabel: document.getElementById('theme-label'),
  carouselRegion: document.getElementById('carousel-region'),
  track: document.getElementById('carousel-track'),
  dotsNav: document.getElementById('dots-nav'),
  thumbsGrid: document.getElementById('thumbs-grid'),
  slideCounter: document.getElementById('slide-counter'),
  prevBtn: document.getElementById('prev-btn'),
  nextBtn: document.getElementById('next-btn'),
  autoplayBtn: document.getElementById('autoplay-btn'),
  viewButtons: Array.from(document.querySelectorAll('[data-view]')),
  alignButtons: Array.from(document.querySelectorAll('[data-align]')),
};

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  els.themeLabel.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
  els.themeBtn.setAttribute('aria-label', `Cycle theme (current: ${theme})`);
  try {
    localStorage.setItem('snap-carousel-theme', theme);
  } catch {
    // Ignore storage issues.
  }
}

function buildSlideArt(slide) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 420 190');
  svg.setAttribute('width', '420');
  svg.setAttribute('height', '190');
  svg.setAttribute('aria-hidden', 'true');

  if (slide.shape === 'bars') {
    [55, 115, 85, 140, 100].forEach((height, idx) => {
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(65 + idx * 62));
      rect.setAttribute('y', String(165 - height));
      rect.setAttribute('width', '38');
      rect.setAttribute('height', String(height));
      rect.setAttribute('rx', '8');
      rect.setAttribute('fill', slide.hueA);
      rect.setAttribute('fill-opacity', String(0.45 + idx * 0.1));
      svg.append(rect);
    });
  } else if (slide.shape === 'waves') {
    for (let i = 0; i < 3; i += 1) {
      const path = document.createElementNS(ns, 'path');
      const offset = i * 24;
      path.setAttribute('d', `M20 ${120 + offset / 2} Q 120 ${40 + offset}, 210 ${105} T 400 ${75 + offset / 2}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', i % 2 === 0 ? slide.hueA : slide.hueB);
      path.setAttribute('stroke-width', '5');
      path.setAttribute('stroke-linecap', 'round');
      svg.append(path);
    }
  } else if (slide.shape === 'grid') {
    for (let c = 0; c < 5; c += 1) {
      for (let r = 0; r < 2; r += 1) {
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(55 + c * 64));
        rect.setAttribute('y', String(36 + r * 64));
        rect.setAttribute('width', '48');
        rect.setAttribute('height', '48');
        rect.setAttribute('rx', '10');
        rect.setAttribute('fill', (c + r) % 2 === 0 ? slide.hueA : slide.hueB);
        rect.setAttribute('fill-opacity', '0.68');
        svg.append(rect);
      }
    }
  } else {
    [72, 50, 28].forEach((r, idx) => {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', '210');
      circle.setAttribute('cy', '95');
      circle.setAttribute('r', String(r));
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke', idx % 2 === 0 ? slide.hueA : slide.hueB);
      circle.setAttribute('stroke-width', '8');
      svg.append(circle);
    });
  }
  return svg;
}

function renderSlides() {
  const slideCards = SLIDES.map((slide, idx) => {
    const article = document.createElement('article');
    article.className = 'slide-card';
    article.dataset.index = String(idx);
    article.setAttribute('aria-roledescription', 'slide');
    article.setAttribute('aria-label', `${idx + 1} of ${SLIDES.length}: ${slide.title}`);

    const art = document.createElement('div');
    art.className = 'slide-art';
    art.style.background = `linear-gradient(135deg, color-mix(in oklch, ${slide.hueA} 20%, transparent), color-mix(in oklch, ${slide.hueB} 22%, transparent))`;
    art.append(buildSlideArt(slide));

    const body = document.createElement('div');
    body.className = 'slide-body';
    const kicker = document.createElement('span');
    kicker.className = 'slide-kicker';
    kicker.textContent = slide.kicker;

    const title = document.createElement('h2');
    title.className = 'slide-title';
    title.textContent = slide.title;

    const desc = document.createElement('p');
    desc.className = 'slide-desc';
    desc.textContent = slide.desc;

    body.append(kicker, title, desc);
    article.append(art, body);
    return article;
  });

  const dotButtons = SLIDES.map((slide, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dot-btn';
    btn.dataset.goto = String(idx);
    btn.setAttribute('aria-label', `Go to slide ${idx + 1}: ${slide.title}`);
    return btn;
  });

  const thumbButtons = SLIDES.map((slide, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'thumb-btn';
    btn.dataset.goto = String(idx);
    const small = document.createElement('small');
    small.textContent = slide.kicker;
    const strong = document.createElement('strong');
    strong.textContent = slide.title;
    btn.append(small, strong);
    return btn;
  });

  els.track.replaceChildren(...slideCards);
  els.dotsNav.replaceChildren(...dotButtons);
  els.thumbsGrid.replaceChildren(...thumbButtons);
}

function updateActiveIndicators(index) {
  state.activeIndex = index;
  const current = SLIDES[index];
  els.slideCounter.textContent = `Slide ${index + 1} of ${SLIDES.length} — ${current.title}`;

  for (const dot of els.dotsNav.children) {
    const active = Number(dot.dataset.goto) === index;
    dot.classList.toggle('is-active', active);
    if (active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  }

  for (const thumb of els.thumbsGrid.children) {
    const active = Number(thumb.dataset.goto) === index;
    thumb.classList.toggle('is-active', active);
    if (active) thumb.setAttribute('aria-current', 'true');
    else thumb.removeAttribute('aria-current');
  }
}

function goToSlide(index) {
  const wrapped = (index + SLIDES.length) % SLIDES.length;
  const targetCard = els.track.children[wrapped];
  if (!targetCard) return;

  targetCard.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    inline: state.align === 'center' ? 'center' : 'start',
    block: 'nearest',
  });
  updateActiveIndicators(wrapped);
}

function setupObserver() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      let best = null;
      for (const entry of entries) {
        if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
          best = entry;
        }
      }
      if (best) {
        updateActiveIndicators(Number(best.target.dataset.index));
      }
    },
    { root: els.track, threshold: [0.55, 0.8] }
  );

  for (const card of els.track.children) observer.observe(card);
}

function setupPointerDrag() {
  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;

  els.track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    isDown = true;
    startX = event.clientX;
    startScrollLeft = els.track.scrollLeft;
    els.track.classList.add('is-dragging');
    els.track.setPointerCapture(event.pointerId);
  });

  els.track.addEventListener('pointermove', (event) => {
    if (!isDown) return;
    const dx = event.clientX - startX;
    els.track.scrollLeft = startScrollLeft - dx;
  });

  const endDrag = () => {
    if (!isDown) return;
    isDown = false;
    els.track.classList.remove('is-dragging');
  };

  els.track.addEventListener('pointerup', endDrag);
  els.track.addEventListener('pointercancel', endDrag);
}

function syncAutoplay() {
  clearInterval(state.autoplayTimer);
  state.autoplayTimer = null;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!state.autoplay || prefersReduced) {
    if (prefersReduced && state.autoplay) {
      state.autoplay = false;
      els.autoplayBtn.setAttribute('aria-pressed', 'false');
      els.autoplayBtn.textContent = 'Auto-Play: Off (Reduced Motion)';
    }
    return;
  }

  state.autoplayTimer = setInterval(() => {
    goToSlide(state.activeIndex + 1);
  }, 4000);
}

function init() {
  setTheme(state.theme);
  renderSlides();
  updateActiveIndicators(0);
  setupObserver();
  setupPointerDrag();

  els.themeBtn.addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(state.theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  });

  els.prevBtn.addEventListener('click', () => goToSlide(state.activeIndex - 1));
  els.nextBtn.addEventListener('click', () => goToSlide(state.activeIndex + 1));

  document.addEventListener('click', (event) => {
    const gotoBtn = event.target.closest('[data-goto]');
    if (gotoBtn) {
      goToSlide(Number(gotoBtn.dataset.goto));
    }
  });

  els.carouselRegion.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToSlide(state.activeIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToSlide(state.activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToSlide(SLIDES.length - 1);
    }
  });

  for (const btn of els.viewButtons) {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view || 'single';
      els.track.dataset.view = state.view;
      for (const item of els.viewButtons) {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      }
      goToSlide(state.activeIndex);
    });
  }

  for (const btn of els.alignButtons) {
    btn.addEventListener('click', () => {
      state.align = btn.dataset.align || 'center';
      els.track.dataset.align = state.align;
      for (const item of els.alignButtons) {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      }
      goToSlide(state.activeIndex);
    });
  }

  els.autoplayBtn.addEventListener('click', () => {
    state.autoplay = !state.autoplay;
    els.autoplayBtn.setAttribute('aria-pressed', String(state.autoplay));
    els.autoplayBtn.textContent = state.autoplay ? 'Auto-Play: On' : 'Auto-Play: Off';
    syncAutoplay();
  });

  els.carouselRegion.addEventListener('pointerenter', () => clearInterval(state.autoplayTimer));
  els.carouselRegion.addEventListener('pointerleave', syncAutoplay);
  els.carouselRegion.addEventListener('focusin', () => clearInterval(state.autoplayTimer));
  els.carouselRegion.addEventListener('focusout', syncAutoplay);
}

init();
