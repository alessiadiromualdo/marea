(() => {
  const charts = document.querySelectorAll('[data-marea-chart]');
  if (charts.length === 0) {
    return;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  // Curva morbida Catmull-Rom -> cubic Bezier che passa esattamente per tutti i punti
  function buildSmoothPath(points) {
    if (points.length === 0) return '';
    if (points.length === 1) {
      return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    }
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

  charts.forEach((chart) => {
    const svg = chart.querySelector('.block-chart__svg');
    const gridGroup = chart.querySelector('.block-chart__grid');
    const axesGroup = chart.querySelector('.block-chart__axes');
    const curvePath = chart.querySelector('.block-chart__curve');
    const dotsGroup = chart.querySelector('.block-chart__dots');

    if (!svg || !gridGroup || !axesGroup || !curvePath || !dotsGroup) {
      return;
    }

    let rawPoints = [];
    try {
      rawPoints = JSON.parse(chart.dataset.points || '[]');
    } catch {
      rawPoints = [];
    }

    if (!Array.isArray(rawPoints) || rawPoints.length === 0) {
      return;
    }

    let hasAnimated = false;
    let animTimer = null;

    function render({ animate = false } = {}) {
      const rect = chart.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      if (w < 20 || h < 20) {
        return;
      }

      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

      const dotRadius = window.innerWidth <= 720 ? 8 : 11;
      const padLeft = Math.max(dotRadius + 6, 16);
      const padRight = Math.max(dotRadius + 6, 16);
      const padTop = Math.max(dotRadius + 4, 14);
      const padBottom = Math.max(dotRadius + 8, 18);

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

      // Calcolo coordinate punti (valore 0 = basso, 100 = alto)
      const total = rawPoints.length;
      const coords = rawPoints.map((pt, i) => {
        const nx = total > 1 ? i / (total - 1) : 0.5;
        const val = Math.max(0, Math.min(100, Number(pt.value ?? 50)));
        const ny = 1 - val / 100;
        return {
          x: plot.left + nx * plot.width,
          y: plot.top + ny * plot.height,
          color: pt.color || '#80BFFF',
          label: pt.label || '',
          value: val,
        };
      });

      // Tacche verticali leggere sull'asse X
      coords.forEach((pt) => {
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

      // Curva morbida
      const d = buildSmoothPath(coords);
      curvePath.setAttribute('d', d);
      const totalLen = coords.length > 1 ? curvePath.getTotalLength() : 0;
      curvePath.style.strokeDasharray = `${totalLen}`;

      // Pallini colorati indipendenti
      dotsGroup.innerHTML = '';
      const dotEls = coords.map((pt) => {
        const circle = createSvgEl('circle', {
          cx: pt.x.toFixed(1),
          cy: pt.y.toFixed(1),
          r: dotRadius,
          fill: pt.color,
          class: 'block-chart__dot',
        });
        if (pt.label) {
          const title = createSvgEl('title', {});
          title.textContent = `${pt.label}: ${pt.value}%`;
          circle.appendChild(title);
        }
        dotsGroup.appendChild(circle);
        return circle;
      });

      clearTimeout(animTimer);
      if (animate && !reducedMotion) {
        curvePath.style.transition = 'none';
        curvePath.style.strokeDashoffset = `${totalLen}`;
        dotEls.forEach((dot) => {
          dot.style.opacity = '0';
        });

        void chart.offsetWidth;

        curvePath.style.transition = 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)';
        curvePath.style.strokeDashoffset = '0';

        dotEls.forEach((dot, i) => {
          setTimeout(() => {
            dot.style.opacity = '1';
          }, 80 + i * 55);
        });
      } else {
        curvePath.style.transition = 'none';
        curvePath.style.strokeDashoffset = '0';
        dotEls.forEach((dot) => {
          dot.style.opacity = '1';
        });
      }
    }

    function playAnimation() {
      hasAnimated = true;
      render({ animate: true });
    }

    chart.addEventListener('click', playAnimation);
    chart.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        playAnimation();
      }
    });

    if (typeof IntersectionObserver !== 'undefined' && !reducedMotion) {
      render({ animate: false });
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting) && !hasAnimated) {
            playAnimation();
            io.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      io.observe(chart);
    } else {
      render({ animate: false });
    }

    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => render({ animate: false }));
    });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => render({ animate: false }));
      ro.observe(chart);
    }
  });
})();
