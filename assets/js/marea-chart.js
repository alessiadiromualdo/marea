(() => {
  function initMareaChart(root = document) {
    const chart = root.querySelector('[data-marea-chart]');
    const intro = root.querySelector('.block-intro');
    const dots = intro ? Array.from(intro.querySelectorAll('.block-intro__dot')) : [];

    if (!chart || dots.length === 0 || chart.dataset.mareaReady === '1') {
      return;
    }
    chart.dataset.mareaReady = '1';

  const svg = chart.querySelector('.block-chart__svg');
  const gridGroup = chart.querySelector('.block-chart__grid');
  const axesGroup = chart.querySelector('.block-chart__axes');
  const curvePath = chart.querySelector('.block-chart__curve');

  if (!svg || !gridGroup || !axesGroup || !curvePath) {
    return;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Coordinate normalizzate ipotetiche (x da sinistra a destra, y dall'alto 0 al basso 1)
  const PRESET_POINTS = [
    [0.05, 0.74],
    [0.15, 0.40],
    [0.25, 0.60],
    [0.36, 0.20],
    [0.46, 0.48],
    [0.57, 0.14],
    [0.67, 0.66],
    [0.77, 0.32],
    [0.86, 0.54],
    [0.95, 0.24],
  ];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let cachedLayout = null;
  let currentProgress = 0;
  let targetProgress = 0;
  let animRaf = null;
  let lastFrameTime = 0;
  let resizeRaf = null;

  function clamp01(value) {
    if (value <= 0) return 0;
    if (value >= 1) return 1;
    return value;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function getPointCoords(index, total, plot) {
    if (index < PRESET_POINTS.length) {
      const [nx, ny] = PRESET_POINTS[index];
      return {
        x: plot.left + nx * plot.width,
        y: plot.top + ny * plot.height,
      };
    }
    const nx = total > 1 ? index / (total - 1) : 0.5;
    const ny = 0.5 + 0.32 * Math.sin(index * 1.4);
    return {
      x: plot.left + nx * plot.width,
      y: plot.top + ny * plot.height,
    };
  }

  // Curva morbida Catmull-Rom -> cubic Bezier che passa esattamente per tutti i 10 punti
  function buildSmoothPath(points) {
    if (points.length < 2) return '';
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function measureDotBaseCenters() {
    const prevTransitions = dots.map((dot) => dot.style.transition);
    const prevTransforms = dots.map((dot) => dot.style.transform);

    dots.forEach((dot) => {
      dot.style.transition = 'none';
      dot.style.transform = 'translate3d(0px, 0px, 0px)';
    });

    void chart.offsetWidth;

    const centers = dots.map((dot) => {
      const r = dot.getBoundingClientRect();
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      };
    });

    dots.forEach((dot, i) => {
      dot.style.transform = prevTransforms[i];
      dot.style.transition = prevTransitions[i];
    });

    return centers;
  }

  function computeLayout() {
    const chartRect = chart.getBoundingClientRect();
    const w = chartRect.width;
    const h = chartRect.height;

    if (w < 20 || h < 20) {
      return null;
    }

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const dotRadius = (dots[0].getBoundingClientRect().width || 22) / 2;
    const padLeft = Math.max(dotRadius + 6, 16);
    const padRight = Math.max(dotRadius + 3, 13);
    const padTop = Math.max(dotRadius + 3, 13);
    const padBottom = Math.max(dotRadius + 6, 16);

    const plot = {
      left: padLeft,
      top: padTop,
      width: Math.max(10, w - padLeft - padRight),
      height: Math.max(10, h - padTop - padBottom),
      axisLeft: 1,
      axisBottom: h - 1,
    };

    // Griglia orizzontale tratteggiata
    gridGroup.innerHTML = '';
    const hLines = 4;
    for (let i = 0; i < hLines; i++) {
      const y = padTop + (i / (hLines - 1)) * plot.height;
      gridGroup.appendChild(
        createSvgEl('line', {
          x1: plot.axisLeft,
          y1: y.toFixed(1),
          x2: w.toFixed(1),
          y2: y.toFixed(1),
          class: 'block-chart__gridline',
        })
      );
    }

    // Assi cartesiani L (Y a sinistra, X in basso)
    axesGroup.innerHTML = '';
    axesGroup.appendChild(
      createSvgEl('line', {
        x1: plot.axisLeft,
        y1: 0,
        x2: plot.axisLeft,
        y2: plot.axisBottom,
        class: 'block-chart__axis',
      })
    );
    axesGroup.appendChild(
      createSvgEl('line', {
        x1: plot.axisLeft,
        y1: plot.axisBottom,
        x2: w.toFixed(1),
        y2: plot.axisBottom,
        class: 'block-chart__axis',
      })
    );

    const points = dots.map((_, i) => getPointCoords(i, dots.length, plot));

    // Tacche verticali leggere sull'asse X
    points.forEach((pt) => {
      axesGroup.appendChild(
        createSvgEl('line', {
          x1: pt.x.toFixed(1),
          y1: (plot.axisBottom - 4).toFixed(1),
          x2: pt.x.toFixed(1),
          y2: plot.axisBottom,
          class: 'block-chart__tick',
        })
      );
    });

    const d = buildSmoothPath(points);
    curvePath.setAttribute('d', d);
    const totalLen = curvePath.getTotalLength();
    curvePath.style.strokeDasharray = `${totalLen}`;

    const baseCenters = measureDotBaseCenters();
    const deltas = dots.map((_, i) => {
      const targetX = chartRect.left + points[i].x;
      const targetY = chartRect.top + points[i].y;
      return {
        dx: targetX - baseCenters[i].x,
        dy: targetY - baseCenters[i].y,
      };
    });

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const chartDocTop = chartRect.top + scrollY;

    return {
      totalLen,
      deltas,
      chartDocTop,
    };
  }

  function getScrollProgress(layout) {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    // Senza scorrimento il grafico non appare per niente
    if (maxScroll <= 0 || scrollY <= 0) {
      return 0;
    }

    const vh = window.innerHeight || 800;
    let startScroll = 0;
    let distance = 240;

    if (layout.chartDocTop < vh * 0.85) {
      startScroll = 0;
      distance = Math.min(360, Math.max(210, Math.round(layout.chartDocTop * 0.85)));
    } else {
      startScroll = Math.max(0, layout.chartDocTop - vh * 0.85);
      distance = Math.min(420, Math.max(240, Math.round(vh * 0.48)));
    }

    let endScroll = Math.min(maxScroll, startScroll + distance);
    if (endScroll <= startScroll) {
      endScroll = startScroll + 1;
    }

    const raw = clamp01((scrollY - startScroll) / (endScroll - startScroll));
    if (reducedMotion) {
      return raw >= 0.25 ? 1 : 0;
    }
    return raw;
  }

  function renderProgress(progress) {
    if (!cachedLayout) return;

    const { totalLen, deltas } = cachedLayout;

    if (progress <= 0.0005) {
      svg.style.opacity = '0';
      curvePath.style.strokeDashoffset = `${totalLen}`;
      chart.classList.remove('is-formed');
      dots.forEach((dot) => {
        dot.classList.remove('is-in-chart');
        dot.style.transition = 'none';
        dot.style.transform = '';
      });
      return;
    }

    // Assi e griglia compaiono progressivamente mentre si scorre verso il basso
    const frameOpacity = easeOutCubic(clamp01(progress / 0.45));
    svg.style.opacity = frameOpacity.toFixed(3);

    // I pallini migrano progressivamente dal testo introduttivo al grafico con leggero sfasamento
    const totalDots = dots.length;
    const maxStagger = 0.32;
    const travelSpan = 0.48;

    dots.forEach((dot, i) => {
      const start = totalDots > 1 ? (i / (totalDots - 1)) * maxStagger : 0;
      const localT = clamp01((progress - start) / travelSpan);
      const eased = easeInOutCubic(localT);

      dot.style.transition = 'none';

      if (eased <= 0.001) {
        dot.classList.remove('is-in-chart');
        dot.style.transform = '';
      } else {
        dot.classList.add('is-in-chart');
        const x = deltas[i].dx * eased;
        const y = deltas[i].dy * eased;
        dot.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px)`;
      }
    });

    // La curva si disegna man mano che i pallini raggiungono il grafico
    const curveT = easeOutCubic(clamp01((progress - 0.35) / 0.65));
    curvePath.style.transition = 'none';
    curvePath.style.strokeDashoffset = (totalLen * (1 - curveT)).toFixed(2);

    if (progress >= 0.99) {
      chart.classList.add('is-formed');
    } else {
      chart.classList.remove('is-formed');
    }
  }

  function stepAnimation(now) {
    animRaf = null;
    if (!cachedLayout) return;

    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
    lastFrameTime = now;

    if (reducedMotion) {
      currentProgress = targetProgress;
      renderProgress(currentProgress);
      return;
    }

    // Smorzamento leggero indipendente dal refresh rate per un movimento più lento e fluido
    const smoothing = 1 - Math.exp(-dt * 6.5);
    currentProgress += (targetProgress - currentProgress) * smoothing;

    if (Math.abs(targetProgress - currentProgress) < 0.0008) {
      currentProgress = targetProgress;
      renderProgress(currentProgress);
      lastFrameTime = 0;
      return;
    }

    renderProgress(currentProgress);
    animRaf = requestAnimationFrame(stepAnimation);
  }

  function syncLayout() {
    if (!chart.isConnected) return;
    cachedLayout = computeLayout();
    if (!cachedLayout) return;
    targetProgress = getScrollProgress(cachedLayout);
    currentProgress = targetProgress;
    renderProgress(currentProgress);
  }

  function onScroll() {
    if (!chart.isConnected || !cachedLayout) return;
    targetProgress = getScrollProgress(cachedLayout);
    if (!animRaf) {
      lastFrameTime = 0;
      animRaf = requestAnimationFrame(stepAnimation);
    }
  }

  // Inizializzazione
  syncLayout();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncLayout);
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  window.addEventListener('resize', () => {
    if (!chart.isConnected) return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(syncLayout);
  });

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (!chart.isConnected) {
        ro.disconnect();
        return;
      }
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(syncLayout);
    });
    ro.observe(chart);
  }
  }

  window.MareaInitChart = initMareaChart;
  initMareaChart(document);
})();
