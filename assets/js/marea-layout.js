(() => {
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const htmlCache = new Map();
  let isNavigating = false;
  let isStoriaNavigating = false;
  let syncHeaderShortWidth = () => {};
  let syncReadingProgress = () => {};
  let headerResizeObserver = null;
  let progressResizeObserver = null;
  let mobileHighlightObserver = null;
  const mobileHighlightQuery = window.matchMedia('(max-width: 720px), (hover: none) and (pointer: coarse)');

  const LAYER_COLOR_MAP = {
    emozioni: '#FF6666',
    ambientazione: '#FFF176',
    animali: '#83E6A0',
    meteo: '#80BFFF',
    esoterismo: '#C49AFF',
  };

  function initHeader() {
    if (headerResizeObserver) {
      headerResizeObserver.disconnect();
      headerResizeObserver = null;
    }

    const headerList = document.querySelector('.site-header__list');
    if (!headerList) {
      syncHeaderShortWidth = () => {};
      return;
    }

    const headerItems = Array.from(headerList.querySelectorAll('.site-header__item'));
    const inactiveCount = Math.max(1, headerItems.length - 1);
    headerList.style.setProperty('--header-inactive-count', String(inactiveCount));

    syncHeaderShortWidth = function () {
      if (!headerList.isConnected) return;
      const headerWidth = headerList.getBoundingClientRect().width;
      const activeWidth = Math.min(710, window.innerWidth * 0.55);
      const shortWidth = Math.max(0, (headerWidth - activeWidth) / inactiveCount);

      if (shortWidth > 0) {
        document.documentElement.style.setProperty('--marea-header-short', `${shortWidth.toFixed(2)}px`);
      }
    };

    syncHeaderShortWidth();

    if (typeof ResizeObserver !== 'undefined') {
      headerResizeObserver = new ResizeObserver(syncHeaderShortWidth);
      headerResizeObserver.observe(headerList);
    }

    if (headerList.dataset.mareaReady === '1') return;
    headerList.dataset.mareaReady = '1';

    // Transizione fluida tra i blocchi dell'header (About, Marea, Risma) prima della navigazione
    headerItems.forEach((item) => {
      const link = item.querySelector('.site-header__link');
      if (!link) return;

      link.addEventListener('click', (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          link.target === '_blank' ||
          reduceMotionQuery.matches
        ) {
          return;
        }

        let targetUrl;
        try {
          targetUrl = new URL(link.href, window.location.href);
        } catch {
          return;
        }

        if (targetUrl.origin !== window.location.origin) {
          return;
        }

        const isSamePage =
          targetUrl.pathname === window.location.pathname &&
          targetUrl.search === window.location.search &&
          !targetUrl.hash;

        if (isSamePage || item.classList.contains('is-active')) {
          return;
        }

        event.preventDefault();
        if (isNavigating) return;
        isNavigating = true;

        const prefetch = document.createElement('link');
        prefetch.rel = 'prefetch';
        prefetch.href = targetUrl.href;
        document.head.appendChild(prefetch);

        headerList.classList.add('is-transitioning');

        headerItems.forEach((otherItem) => {
          const otherLink = otherItem.querySelector('.site-header__link');
          const active = otherItem === item;
          otherItem.classList.toggle('is-active', active);
          if (otherLink) {
            otherLink.classList.toggle('is-active', active);
            if (active) {
              otherLink.setAttribute('aria-current', 'page');
            } else {
              otherLink.removeAttribute('aria-current');
            }
          }
        });

        document.body.classList.add('is-navigating');

        let navigated = false;
        const go = () => {
          if (navigated) return;
          navigated = true;
          window.location.assign(targetUrl.href);
        };

        const onTransitionEnd = (e) => {
          if (e.target === item && e.propertyName === 'flex-basis') {
            item.removeEventListener('transitionend', onTransitionEnd);
            go();
          }
        };

        item.addEventListener('transitionend', onTransitionEnd);
        window.setTimeout(go, 480);
      });
    });
  }

  function fetchPageHtml(url) {
    if (!url) return Promise.reject(new Error('Missing URL'));
    if (htmlCache.has(url)) {
      return Promise.resolve(htmlCache.get(url));
    }
    const promise = fetch(url, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((html) => {
        htmlCache.set(url, html);
        return html;
      })
      .catch((err) => {
        htmlCache.delete(url);
        throw err;
      });
    htmlCache.set(url, promise);
    return promise;
  }

  function prefetchUrl(url) {
    if (!url || htmlCache.has(url)) return;
    fetchPageHtml(url).catch(() => {});
  }

  function syncEdgeColorFromLayers(activeLayerKeys) {
    const portals = Array.from(document.querySelectorAll('[data-storia-portal]'));
    if (!portals.length) return;

    const colors = (activeLayerKeys || [])
      .map((key) => {
        const itemEl = document.querySelector(`.block-layers__item[data-layer="${key}"]`);
        const cssColor = itemEl ? itemEl.style.getPropertyValue('--layer-color').trim() : '';
        return cssColor || LAYER_COLOR_MAP[key] || '';
      })
      .filter(Boolean);

    if (colors.length === 0) {
      portals.forEach((portal) => {
        portal.classList.remove('has-layer-color');
      });
      return;
    }

    let fill;
    if (colors.length === 1) {
      fill = colors[0];
    } else {
      const stops = colors.map((color, idx) => {
        const pct = ((idx / (colors.length - 1)) * 100).toFixed(2);
        return `${color} ${pct}%`;
      });
      fill = `linear-gradient(180deg, ${stops.join(', ')})`;
    }

    portals.forEach((portal) => {
      portal.style.setProperty('--storia-layer-fill', fill);
      updateWaveGradient(portal, colors);
      portal.classList.add('has-layer-color');
    });
  }

  function updateWaveGradient(portal, colors) {
    const grad = portal.querySelector('[data-storia-wave-gradient]');
    if (!grad || !colors.length) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    while (grad.firstChild) {
      grad.removeChild(grad.firstChild);
    }

    const stopList = colors.length === 1
      ? [
          { offset: '0%', color: colors[0] },
          { offset: '100%', color: colors[0] },
        ]
      : colors.map((color, idx) => ({
          offset: `${((idx / (colors.length - 1)) * 100).toFixed(2)}%`,
          color,
        }));

    stopList.forEach(({ offset, color }) => {
      const stop = document.createElementNS(svgNS, 'stop');
      stop.setAttribute('offset', offset);
      stop.setAttribute('stop-color', color);
      grad.appendChild(stop);
    });
  }

  function initComponentScripts(root = document) {
    if (typeof window.MareaInitChart === 'function') window.MareaInitChart(root);
    if (typeof window.MareaInitSlider === 'function') window.MareaInitSlider(root);
    if (typeof window.MareaInitDiagram === 'function') window.MareaInitDiagram(root);
    if (typeof window.MareaInitLayers === 'function') window.MareaInitLayers(root);
    if (typeof window.MareaInitStory === 'function') window.MareaInitStory(root);
  }

  function buildSlotFromElements(elements, isStoria, scrollOffsetY) {
    const slot = document.createElement('div');
    slot.className = `marea-page-slot ${isStoria ? 'marea-page-slot--storia page--storia' : 'marea-page-slot--home'}`;

    const viewport = document.createElement('div');
    viewport.className = 'marea-page-slot__viewport';

    let headerEl = null;
    let mainEl = null;
    let portalEl = null;

    elements.forEach((el) => {
      if (!el) return;
      if (el.matches('header.site-header, [data-storia-progress]')) {
        headerEl = el;
      } else if (el.matches('main.site-main')) {
        mainEl = el;
      } else if (el.matches('[data-storia-portal]')) {
        portalEl = el;
      }
    });

    if (mainEl) {
      if (scrollOffsetY > 0) {
        mainEl.style.transform = `translate3d(0, -${scrollOffsetY}px, 0)`;
      }
      viewport.appendChild(mainEl);
    }
    slot.appendChild(viewport);
    if (headerEl) slot.appendChild(headerEl);
    if (portalEl) slot.appendChild(portalEl);

    return { slot, headerEl, mainEl, portalEl };
  }

  async function runSimultaneousPageSlide(targetUrl, side, activePortal) {
    const html = await fetchPageHtml(targetUrl.href);
    const parser = new DOMParser();
    const nextDoc = parser.parseFromString(html, 'text/html');

    const nextHeader = nextDoc.body.querySelector('header.site-header, [data-storia-progress]');
    const nextMain = nextDoc.body.querySelector('main.site-main');
    const nextPortal = nextDoc.body.querySelector('[data-storia-portal]');

    if (!nextMain) {
      window.location.assign(targetUrl.href);
      return;
    }

    const adoptedNextElements = [nextHeader, nextMain, nextPortal]
      .filter(Boolean)
      .map((el) => document.adoptNode(el));

    const currentScrollY = window.scrollY || window.pageYOffset || 0;
    const currentIsStoria = document.body.classList.contains('page--storia');
    const nextIsStoria = nextDoc.body.classList.contains('page--storia');
    const isCompactViewport = window.matchMedia('(max-width: 720px)').matches;

    const currentHeader = document.body.querySelector(':scope > header.site-header, :scope > [data-storia-progress]');
    const currentMain = document.body.querySelector(':scope > main.site-main');
    const currentPortal = activePortal || document.body.querySelector(':scope > [data-storia-portal]');

    // Cattura la posizione visiva esatta di indice e layer binari prima di impacchettare la pagina corrente nello stage
    let pinnedSnapshots = [];
    if (currentIsStoria && currentMain) {
      const pinnedSelector = isCompactViewport
        ? '.block-layers__toggle, .block-story-index__toggle'
        : '.layout-column:has(.block-layers) > .layout-blocks, .layout-column:has(.block-story-index) > .layout-blocks';
      pinnedSnapshots = Array.from(currentMain.querySelectorAll(pinnedSelector)).map((el) => ({
        el,
        beforeTop: el.getBoundingClientRect().top,
      }));
    }

    const currentSlotData = buildSlotFromElements(
      [currentHeader, currentMain, currentPortal],
      currentIsStoria,
      currentScrollY
    );
    const nextSlotData = buildSlotFromElements(adoptedNextElements, nextIsStoria, 0);

    // Pre-imposta --header-inactive-count sulla header entrante prima del primo frame
    if (nextSlotData.headerEl) {
      const nextHeaderList = nextSlotData.headerEl.querySelector('.site-header__list');
      if (nextHeaderList) {
        const itemsCount = nextHeaderList.querySelectorAll('.site-header__item').length;
        nextHeaderList.style.setProperty('--header-inactive-count', String(Math.max(1, itemsCount - 1)));
      }
    }

    const stage = document.createElement('div');
    stage.className = 'marea-page-stage';
    const track = document.createElement('div');
    track.className = 'marea-page-track';

    const goingForward = side === 'right'; // destra -> sinistra (Marea -> MAREA - STORIA)
    if (goingForward) {
      // Pagina corrente a sinistra, nuova pagina a destra: trasla da 0 a -50%
      track.appendChild(currentSlotData.slot);
      track.appendChild(nextSlotData.slot);
      track.style.transform = 'translate3d(0, 0, 0)';
    } else {
      // Nuova pagina a sinistra, pagina corrente a destra: trasla da -50% a 0
      track.appendChild(nextSlotData.slot);
      track.appendChild(currentSlotData.slot);
      track.style.transform = 'translate3d(-50%, 0, 0)';
    }

    stage.appendChild(track);
    document.body.classList.add('is-page-sliding');
    document.body.appendChild(stage);

    // Pre-inizializza i componenti della pagina entrante così grafico/slider/diagrammi sono già pronti
    initComponentScripts(nextSlotData.slot);

    // Forza layout e compensa eventuali scostamenti verticali degli elementi fissi/sticky della pagina uscente
    void track.offsetWidth;
    pinnedSnapshots.forEach(({ el, beforeTop }) => {
      const afterTop = el.getBoundingClientRect().top;
      const deltaY = beforeTop - afterTop;
      if (Math.abs(deltaY) > 0.5) {
        el.style.transform = `translate3d(0, ${deltaY.toFixed(2)}px, 0)`;
      }
    });

    const targetTransform = goingForward ? 'translate3d(-50%, 0, 0)' : 'translate3d(0, 0, 0)';

    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        track.removeEventListener('transitionend', onEnd);
        resolve();
      };
      const onEnd = (e) => {
        if (e.target === track && e.propertyName === 'transform') {
          finish();
        }
      };
      track.addEventListener('transitionend', onEnd);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (currentSlotData.portalEl) {
            currentSlotData.portalEl.classList.add('is-transitioning');
          }
          track.classList.add('is-sliding');
          track.style.transform = targetTransform;
        });
      });

      window.setTimeout(finish, isCompactViewport ? 900 : 1350);
    });

    // Riporta gli elementi della nuova pagina direttamente nel body in un unico frame senza alcuno stacco
    if (nextSlotData.mainEl) {
      nextSlotData.mainEl.style.transform = '';
    }
    const fragment = document.createDocumentFragment();
    if (nextSlotData.headerEl) fragment.appendChild(nextSlotData.headerEl);
    if (nextSlotData.mainEl) fragment.appendChild(nextSlotData.mainEl);
    if (nextSlotData.portalEl) fragment.appendChild(nextSlotData.portalEl);

    document.body.className = nextDoc.body.className;
    document.title = nextDoc.title;

    document.body.insertBefore(fragment, stage);
    stage.remove();

    if (currentScrollY > 0 || window.scrollY > 0) {
      window.scrollTo(0, 0);
    }

    try {
      window.history.pushState({ mareaSpa: true }, '', targetUrl.href);
    } catch {
      // Ignora eventuali errori su history
    }

    isStoriaNavigating = false;
    isNavigating = false;

    initHeader();
    initStoriaPortals();
    initReadingProgress();
    initMobileHighlights();
    initComponentScripts(document);
  }

  function initStoriaPortals() {
    const storiaPortals = Array.from(document.querySelectorAll('[data-storia-portal]'));

    storiaPortals.forEach((portal) => {
      if (portal.parentElement !== document.body) {
        document.body.appendChild(portal);
      }

      const trigger = portal.querySelector('[data-storia-trigger]');
      if (!trigger || trigger.dataset.mareaReady === '1') return;
      trigger.dataset.mareaReady = '1';

      const side = portal.dataset.storiaSide === 'left' ? 'left' : 'right';

      initStoriaWave(portal);

      trigger.addEventListener('pointerenter', () => prefetchUrl(trigger.href), { once: true });
      trigger.addEventListener('focus', () => prefetchUrl(trigger.href), { once: true });

      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => prefetchUrl(trigger.href), { timeout: 1200 });
      } else {
        window.setTimeout(() => prefetchUrl(trigger.href), 400);
      }

      trigger.addEventListener('click', (event) => {
        if (
          side === 'left' &&
          (document.body.classList.contains('is-story-index-open') ||
            (window.matchMedia('(max-width: 720px)').matches && event.clientY > window.innerHeight - 76))
        ) {
          event.preventDefault();
          return;
        }

        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          trigger.target === '_blank' ||
          reduceMotionQuery.matches
        ) {
          return;
        }

        let targetUrl;
        try {
          targetUrl = new URL(trigger.href, window.location.href);
        } catch {
          return;
        }

        if (targetUrl.origin !== window.location.origin) {
          return;
        }

        event.preventDefault();
        if (isStoriaNavigating) return;
        isStoriaNavigating = true;

        // Avvia la preparazione dello stage; is-transitioning viene applicato dopo il montaggio nello stage per evitare interruzioni/scatti su mobile
        runSimultaneousPageSlide(targetUrl, side, portal).catch(() => {
          window.location.assign(targetUrl.href);
        });
      });
    });
  }

  function initStoriaWave(portal) {
    const wavePaths = Array.from(portal.querySelectorAll('[data-storia-wave-path]'));
    if (!wavePaths.length || wavePaths[0].dataset.waveInit === '1') return;
    wavePaths.forEach((el) => {
      el.dataset.waveInit = '1';
    });

    if (reduceMotionQuery.matches) return;

    const isLeft = portal.dataset.storiaSide === 'left';
    const segments = 32;
    const height = 1000;
    const baseX = isLeft ? 9 : 111;
    const closePath = isLeft ? ' L -60 1000 L -60 0 Z' : ' L 180 1000 L 180 0 Z';
    let startTime = null;

    const tick = (now) => {
      if (!wavePaths[0].isConnected) return;

      if (!document.hidden) {
        if (startTime === null) startTime = now;
        const t = (now - startTime) * 0.001;
        const tide = Math.sin(t * 0.72);

        let d = '';
        for (let i = 0; i <= segments; i += 1) {
          const ny = i / segments;
          const y = ny * height;
          const swell1 = Math.sin(ny * Math.PI * 2.1 - t * 1.15);
          const swell2 = Math.sin(ny * Math.PI * 3.8 + t * 0.62) * 0.32;
          const delta = tide * 3.5 + (swell1 + swell2) * 3.8;
          const x = isLeft ? baseX + delta : baseX - delta;
          d += (i === 0 ? 'M ' : ' L ') + x.toFixed(2) + ' ' + y.toFixed(1);
        }
        d += closePath;
        wavePaths.forEach((pathEl) => pathEl.setAttribute('d', d));
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  function initReadingProgress() {
    if (progressResizeObserver) {
      progressResizeObserver.disconnect();
      progressResizeObserver = null;
    }

    const progressWrap = document.querySelector('[data-storia-progress]');
    const progressBar = document.querySelector('[data-storia-progress-bar]');
    const mainEl = document.querySelector('.site-main');

    if (!progressWrap || !progressBar) {
      syncReadingProgress = () => {};
      return;
    }

    let progressRaf = null;

    function clamp01(value) {
      return Math.min(1, Math.max(0, value));
    }

    function updateReadingProgress() {
      progressRaf = null;
      if (!progressBar.isConnected) return;
      const scrollHeight = document.documentElement.scrollHeight;
      const maxScroll = Math.max(0, scrollHeight - window.innerHeight);
      const ratio = maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;

      progressBar.style.transform = `scaleX(${ratio.toFixed(5)})`;
      progressBar.classList.toggle('is-visible', ratio > 0.0005);
      progressWrap.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }

    function scheduleReadingProgress() {
      if (progressRaf) return;
      progressRaf = requestAnimationFrame(updateReadingProgress);
    }

    syncReadingProgress = scheduleReadingProgress;

    if (typeof ResizeObserver !== 'undefined') {
      progressResizeObserver = new ResizeObserver(scheduleReadingProgress);
      if (mainEl) progressResizeObserver.observe(mainEl);
      progressResizeObserver.observe(document.body);
    }

    updateReadingProgress();
  }

  function initMobileHighlights() {
    if (mobileHighlightObserver) {
      mobileHighlightObserver.disconnect();
      mobileHighlightObserver = null;
    }

    const targets = Array.from(document.querySelectorAll('.collection-card'));

    if (!targets.length) return;

    if (!mobileHighlightQuery.matches || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.remove('is-mobile-active'));
      return;
    }

    let initialPass = true;
    mobileHighlightObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            if (initialPass && !reduceMotionQuery.matches) {
              window.setTimeout(() => {
                if (el.isConnected) el.classList.add('is-mobile-active');
              }, 140);
            } else {
              el.classList.add('is-mobile-active');
            }
          } else {
            el.classList.remove('is-mobile-active');
          }
        });
        initialPass = false;
      },
      {
        root: null,
        rootMargin: '-10% 0px -16% 0px',
        threshold: 0.2,
      }
    );

    targets.forEach((el) => mobileHighlightObserver.observe(el));
  }

  // Listener globali unici (registrati una sola volta)
  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      syncHeaderShortWidth();
      syncReadingProgress();
      initMobileHighlights();
    });
  }, { passive: true });

  window.addEventListener('scroll', () => {
    syncReadingProgress();
  }, { passive: true });

  window.addEventListener('load', () => {
    syncHeaderShortWidth();
    syncReadingProgress();
  });

  window.addEventListener('hashchange', () => syncReadingProgress());

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      syncHeaderShortWidth();
      syncReadingProgress();
    }).catch(() => {});
  }

  document.addEventListener('marea:layers-change', (event) => {
    const activeLayers = event.detail && Array.isArray(event.detail.activeLayers)
      ? event.detail.activeLayers
      : [];
    syncEdgeColorFromLayers(activeLayers);
    syncReadingProgress();
  });

  document.addEventListener('marea:chapter-change', () => {
    syncReadingProgress();
  });

  // Feedback visivo evidente sul pallino dei titoli al click/tap su mobile
  document.addEventListener('click', (event) => {
    if (!mobileHighlightQuery.matches) return;
    if (!(event.target instanceof Element)) return;
    const heading = event.target.closest('.block-heading');
    if (!heading) return;
    const bullet = heading.querySelector('.block-heading__bullet[class*="block-heading__bullet--"]');
    if (!bullet) return;

    const link = heading.querySelector('.block-heading__link');
    heading.classList.add('is-tapped');

    if (link && event.target.closest('.block-heading__link')) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') {
        return;
      }
      const href = link.getAttribute('href');
      if (!href) return;
      event.preventDefault();
      window.setTimeout(() => {
        window.location.assign(link.href);
      }, 240);
    } else {
      window.setTimeout(() => {
        heading.classList.remove('is-tapped');
      }, 650);
    }
  });

  // Toggle tinta colore al click sulle immagini del blocco Immagine
  document.addEventListener('click', (event) => {
    const frame = event.target instanceof Element
      ? event.target.closest('[data-image-tint-toggle]')
      : null;
    if (!frame) return;
    const figure = frame.closest('.block-image');
    if (!figure) return;
    const active = figure.classList.toggle('is-tinted');
    frame.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const frame = event.target instanceof Element
      ? event.target.closest('[data-image-tint-toggle]')
      : null;
    if (!frame) return;
    event.preventDefault();
    const figure = frame.closest('.block-image');
    if (!figure) return;
    const active = figure.classList.toggle('is-tinted');
    frame.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  // Navigazione Indietro/Avanti del browser dopo transizione SPA
  window.addEventListener('popstate', () => {
    window.location.reload();
  });

  // Ripristina lo stato se la pagina viene recuperata dalla bfcache
  window.addEventListener('pageshow', () => {
    isNavigating = false;
    isStoriaNavigating = false;
    const headerList = document.querySelector('.site-header__list');
    if (headerList) headerList.classList.remove('is-transitioning');
    document.body.classList.remove('is-navigating', 'is-page-sliding');
    document.querySelectorAll('[data-storia-portal]').forEach((p) => p.classList.remove('is-transitioning'));
    document.querySelectorAll('.block-heading.is-tapped').forEach((h) => h.classList.remove('is-tapped'));
    syncHeaderShortWidth();
    syncReadingProgress();
  });

  // Inizializzazione iniziale
  initHeader();
  initStoriaPortals();
  initReadingProgress();
  initMobileHighlights();
})();
