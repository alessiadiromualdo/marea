(() => {
  const chart = document.querySelector('[data-marea-chart]');
  const intro = document.querySelector('.block-intro');
  const dots = intro ? Array.from(intro.querySelectorAll('.block-intro__dot')) : [];

  if (!chart || dots.length === 0) {
    return;
  }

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
  let isFormed = false;
  let isLockedByClick = false;
  let isHoveringIntro = false;
  let isHoveringChart = false;
  let curveTimer = null;
  let returnTimer = null;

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
    if (!isFormed) {
      curvePath.style.strokeDashoffset = `${totalLen}`;
    } else {
      curvePath.style.strokeDashoffset = '0';
    }

    return { chartRect, points, totalLen };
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

  function moveDotsToChart({ animate = true } = {}) {
    clearTimeout(returnTimer);
    const layout = computeLayout();
    if (!layout) return;

    const baseCenters = measureDotBaseCenters();
    const { chartRect, points } = layout;

    isFormed = true;
    clearTimeout(curveTimer);

    dots.forEach((dot, i) => {
      const targetX = chartRect.left + points[i].x;
      const targetY = chartRect.top + points[i].y;
      const dx = targetX - baseCenters[i].x;
      const dy = targetY - baseCenters[i].y;

      dot.classList.add('is-in-chart');

      if (!animate || reducedMotion) {
        dot.style.transition = 'none';
        dot.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0px)`;
      } else {
        const delay = i * 55;
        dot.style.transition = `transform 0.95s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
        dot.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0px)`;
      }
    });

    if (!animate || reducedMotion) {
      chart.classList.add('is-formed');
      curvePath.style.transition = 'none';
      curvePath.style.strokeDashoffset = '0';
    } else {
      curveTimer = setTimeout(() => {
        chart.classList.add('is-formed');
        curvePath.style.transition = 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)';
        curvePath.style.strokeDashoffset = '0';
      }, 420);
    }
  }

  function returnDotsToText({ animate = true } = {}) {
    clearTimeout(curveTimer);
    clearTimeout(returnTimer);
    isFormed = false;
    chart.classList.remove('is-formed');

    const totalLen = curvePath.getTotalLength();
    curvePath.style.transition = animate && !reducedMotion ? 'stroke-dashoffset 0.35s ease' : 'none';
    curvePath.style.strokeDashoffset = `${totalLen}`;

    dots.forEach((dot, i) => {
      dot.classList.remove('is-in-chart');
      if (!animate || reducedMotion) {
        dot.style.transition = 'none';
        dot.style.transform = '';
      } else {
        const delay = (dots.length - 1 - i) * 40;
        dot.style.transition = `transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
        dot.style.transform = '';
      }
    });
  }

  function scheduleReturnIfIdle() {
    if (isLockedByClick || isHoveringIntro || isHoveringChart) {
      return;
    }
    clearTimeout(returnTimer);
    returnTimer = setTimeout(() => {
      if (!isLockedByClick && !isHoveringIntro && !isHoveringChart && isFormed) {
        returnDotsToText({ animate: true });
      }
    }, 420);
  }

  function syncLayout() {
    if (isFormed) {
      moveDotsToChart({ animate: false });
    } else {
      computeLayout();
    }
  }

  // Passando sopra a uno qualsiasi dei pallini, tutti e 10 migrano a creare il grafico
  dots.forEach((dot) => {
    dot.addEventListener('pointerenter', () => {
      clearTimeout(returnTimer);
      if (!isFormed) {
        moveDotsToChart({ animate: true });
      }
    });
  });

  // Mantieni il grafico visibile mentre il cursore resta sull'area del testo introduttivo o scende sul grafico
  if (intro) {
    intro.addEventListener('pointerenter', () => {
      isHoveringIntro = true;
      clearTimeout(returnTimer);
    });
    intro.addEventListener('pointerleave', () => {
      isHoveringIntro = false;
      scheduleReturnIfIdle();
    });
  }

  chart.addEventListener('pointerenter', () => {
    isHoveringChart = true;
    clearTimeout(returnTimer);
    if (!isFormed) {
      moveDotsToChart({ animate: true });
    }
  });

  chart.addEventListener('pointerleave', () => {
    isHoveringChart = false;
    scheduleReturnIfIdle();
  });

  // Click / tastiera (utile anche su touch): fissa o rilascia lo stato del grafico
  function handleToggle() {
    if (isFormed && isLockedByClick) {
      isLockedByClick = false;
      returnDotsToText({ animate: true });
    } else {
      isLockedByClick = true;
      if (!isFormed) {
        moveDotsToChart({ animate: true });
      }
    }
  }

  chart.addEventListener('click', handleToggle);
  chart.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle();
    }
  });

  // Inizializza il grafico vuoto (i pallini restano in movimento sul primo blocco finché non ci si passa sopra)
  computeLayout();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncLayout);
  }

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(syncLayout);
  });

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => syncLayout());
    ro.observe(chart);
  }
})();
