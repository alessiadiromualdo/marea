(() => {
  const headerList = document.querySelector('.site-header__list');
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isNavigating = false;
  let syncHeaderShortWidth = () => {};

  if (headerList) {
    const headerItems = Array.from(headerList.querySelectorAll('.site-header__item'));
    const inactiveCount = Math.max(1, headerItems.length - 1);
    headerList.style.setProperty('--header-inactive-count', String(inactiveCount));

    syncHeaderShortWidth = function () {
      const headerWidth = headerList.getBoundingClientRect().width;
      const activeWidth = Math.min(710, window.innerWidth * 0.55);
      const shortWidth = Math.max(0, (headerWidth - activeWidth) / inactiveCount);

      if (shortWidth > 0) {
        document.documentElement.style.setProperty('--marea-header-short', `${shortWidth.toFixed(2)}px`);
      }
    };

    syncHeaderShortWidth();

    let raf = null;
    window.addEventListener('resize', () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncHeaderShortWidth);
    });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncHeaderShortWidth);
      ro.observe(headerList);
    }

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

      // Prefetch della pagina di destinazione durante l'animazione
      const prefetch = document.createElement('link');
      prefetch.rel = 'prefetch';
      prefetch.href = targetUrl.href;
      document.head.appendChild(prefetch);

      // Attiva la transizione fluida dell'header solo durante il click di navigazione
      headerList.classList.add('is-transitioning');

      // Attiva visivamente il blocco cliccato con transizione fluida di flex-basis e colori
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

  // Transizione di pagina bidirezionale (destra -> sinistra / sinistra -> destra)
  const STORIA_TRANSITION_KEY = 'marea-storia-transition';
  const storiaPortals = Array.from(document.querySelectorAll('[data-storia-portal]'));
  const prefetchedUrls = new Set();
  const supportsCrossDocVT = 'onpagereveal' in window;
  let isStoriaNavigating = false;

  // Gestione Cross-Document View Transitions: attive solo per la transizione Marea <-> MAREA - STORIA
  if (supportsCrossDocVT) {
    window.addEventListener('pageswap', (event) => {
      if (!event.viewTransition) return;
      if (!isStoriaNavigating) {
        event.viewTransition.skipTransition();
      }
    });

    window.addEventListener('pagereveal', (event) => {
      if (!event.viewTransition) return;
      const isStoriaReveal =
        document.documentElement.classList.contains('storia-vt-forward') ||
        document.documentElement.classList.contains('storia-vt-back');
      if (!isStoriaReveal) {
        event.viewTransition.skipTransition();
        return;
      }
      event.viewTransition.finished.finally(() => {
        document.documentElement.classList.remove('storia-vt-forward', 'storia-vt-back');
      });
    });
  }

  // Fallback: rimuove le classi di ingresso al termine dell'animazione (aggiunte pre-paint in <head>)
  const mainEl = document.querySelector('.site-main');
  if (
    mainEl &&
    (document.documentElement.classList.contains('is-entering-storia') ||
      document.documentElement.classList.contains('is-entering-storia-back'))
  ) {
    mainEl.addEventListener(
      'animationend',
      () => {
        document.documentElement.classList.remove('is-entering-storia', 'is-entering-storia-back');
      },
      { once: true }
    );
  }

  function prefetchUrl(url) {
    if (!url || prefetchedUrls.has(url)) return;
    prefetchedUrls.add(url);
    const prefetch = document.createElement('link');
    prefetch.rel = 'prefetch';
    prefetch.href = url;
    document.head.appendChild(prefetch);
    if (typeof fetch === 'function') {
      fetch(url, { credentials: 'same-origin' }).catch(() => {});
    }
  }

  storiaPortals.forEach((portal) => {
    if (portal.parentElement !== document.body) {
      document.body.appendChild(portal);
    }

    const trigger = portal.querySelector('[data-storia-trigger]');
    if (!trigger) return;

    const side = portal.dataset.storiaSide === 'left' ? 'left' : 'right';

    trigger.addEventListener('pointerenter', () => prefetchUrl(trigger.href), { once: true });
    trigger.addEventListener('focus', () => prefetchUrl(trigger.href), { once: true });

    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => prefetchUrl(trigger.href), { timeout: 1500 });
    } else {
      window.setTimeout(() => prefetchUrl(trigger.href), 600);
    }

    trigger.addEventListener('click', (event) => {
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

      prefetchUrl(targetUrl.href);

      try {
        sessionStorage.setItem(STORIA_TRANSITION_KEY, `${side}:${Date.now()}`);
      } catch {
        // Ignora eventuali restrizioni su sessionStorage
      }

      let navigated = false;
      const go = () => {
        if (navigated) return;
        navigated = true;
        window.location.assign(targetUrl.href);
      };

      if (supportsCrossDocVT) {
        const vtClass = side === 'left' ? 'storia-vt-back' : 'storia-vt-forward';
        document.documentElement.classList.add(vtClass);
        requestAnimationFrame(() => {
          portal.classList.add('is-transitioning');
        });
        // Allarga l'ombra al click e avvia subito la traslazione fluida della pagina principale
        window.setTimeout(go, 130);
        return;
      }

      // Fallback per browser senza Cross-Document View Transitions
      const transitionTarget = mainEl || trigger;
      const onTransitionEnd = (e) => {
        if (e.target === transitionTarget && e.propertyName === 'transform') {
          transitionTarget.removeEventListener('transitionend', onTransitionEnd);
          go();
        }
      };

      transitionTarget.addEventListener('transitionend', onTransitionEnd);

      const navBodyClass = side === 'left' ? 'is-navigating-storia-back' : 'is-navigating-storia';
      requestAnimationFrame(() => {
        portal.classList.add('is-transitioning');
        document.body.classList.add(navBodyClass);
      });

      window.setTimeout(go, 660);
    });
  });

  // Colora la sfumatura laterale in base ai 5 layer binari interattivi attivi (1 colore, sfumatura multipla, arcobaleno a 5 colori)
  const LAYER_COLOR_MAP = {
    emozioni: '#FF6666',
    ambientazione: '#FFF176',
    animali: '#83E6A0',
    meteo: '#80BFFF',
    esoterismo: '#C49AFF',
  };

  function syncEdgeColorFromLayers(activeLayerKeys) {
    if (!storiaPortals.length) return;

    const colors = (activeLayerKeys || [])
      .map((key) => {
        const itemEl = document.querySelector(`.block-layers__item[data-layer="${key}"]`);
        const cssColor = itemEl ? itemEl.style.getPropertyValue('--layer-color').trim() : '';
        return cssColor || LAYER_COLOR_MAP[key] || '';
      })
      .filter(Boolean);

    if (colors.length === 0) {
      storiaPortals.forEach((portal) => {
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

    storiaPortals.forEach((portal) => {
      portal.style.setProperty('--storia-layer-fill', fill);
      portal.classList.add('has-layer-color');
    });
  }

  document.addEventListener('marea:layers-change', (event) => {
    const activeLayers = event.detail && Array.isArray(event.detail.activeLayers)
      ? event.detail.activeLayers
      : [];
    syncEdgeColorFromLayers(activeLayers);
  });

  // Barra di avanzamento lettura nella pagina "MAREA - STORIA"
  // Si adatta alla lunghezza del testo, allo scroll e ai capitoli cliccati
  const progressWrap = document.querySelector('[data-storia-progress]');
  const progressBar = document.querySelector('[data-storia-progress-bar]');
  let syncReadingProgress = () => {};

  if (progressWrap && progressBar) {
    let progressRaf = null;
    let overrideProgress = null;
    let activeChapter = null; // { index: number, total: number }

    function clamp01(value) {
      return Math.min(1, Math.max(0, value));
    }

    function updateReadingProgress() {
      progressRaf = null;
      const scrollHeight = document.documentElement.scrollHeight;
      const maxScroll = Math.max(0, scrollHeight - window.innerHeight);
      const scrollRatio = maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;

      let ratio = scrollRatio;

      if (typeof overrideProgress === 'number' && !Number.isNaN(overrideProgress)) {
        ratio = clamp01(overrideProgress);
      } else if (activeChapter && activeChapter.total > 0) {
        const localRatio = maxScroll > 0 ? scrollRatio : 1;
        ratio = clamp01((activeChapter.index + localRatio) / activeChapter.total);
      }

      progressBar.style.transform = `scaleX(${ratio.toFixed(5)})`;
      progressWrap.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }

    function scheduleReadingProgress() {
      if (progressRaf) return;
      progressRaf = requestAnimationFrame(updateReadingProgress);
    }

    syncReadingProgress = scheduleReadingProgress;

    window.addEventListener('scroll', () => {
      overrideProgress = null;
      scheduleReadingProgress();
    }, { passive: true });
    window.addEventListener('resize', scheduleReadingProgress, { passive: true });
    window.addEventListener('load', scheduleReadingProgress);
    window.addEventListener('hashchange', scheduleReadingProgress);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleReadingProgress).catch(() => {});
    }

    // Adattamento automatico quando cambia la lunghezza del testo o il capitolo attivo
    if (typeof ResizeObserver !== 'undefined') {
      const contentRo = new ResizeObserver(scheduleReadingProgress);
      if (mainEl) contentRo.observe(mainEl);
      contentRo.observe(document.body);
    }

    // Aggiornamento su click di link ancora / selettori di capitolo
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element
        ? event.target.closest('a[href^="#"], [data-chapter], [data-chapter-target]')
        : null;
      if (!target) return;

      const chapterIdx = target.getAttribute('data-chapter-index');
      const chapterTotal = target.getAttribute('data-chapter-total');
      if (chapterIdx !== null && chapterTotal !== null) {
        const idx = Number(chapterIdx);
        const total = Number(chapterTotal);
        if (Number.isFinite(idx) && Number.isFinite(total) && total > 0 && idx >= 0) {
          activeChapter = { index: Math.min(idx, total - 1), total };
          overrideProgress = null;
          scheduleReadingProgress();
          return;
        }
      }

      activeChapter = null;
      overrideProgress = null;
      requestAnimationFrame(scheduleReadingProgress);
      window.setTimeout(scheduleReadingProgress, 350);
    });

    // Evento custom per eventuali cambi capitolo o layer che modificano il testo
    document.addEventListener('marea:chapter-change', (event) => {
      const detail = event.detail || {};
      if (typeof detail.progress === 'number' && !Number.isNaN(detail.progress)) {
        activeChapter = null;
        overrideProgress = detail.progress;
      } else if (
        typeof detail.index === 'number' &&
        typeof detail.total === 'number' &&
        detail.total > 0 &&
        detail.index >= 0
      ) {
        activeChapter = { index: Math.min(detail.index, detail.total - 1), total: detail.total };
        overrideProgress = null;
      } else {
        activeChapter = null;
        overrideProgress = null;
      }
      scheduleReadingProgress();
    });

    document.addEventListener('marea:layers-change', scheduleReadingProgress);

    updateReadingProgress();
  }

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

  // Ripristina lo stato se la pagina viene recuperata dalla bfcache (Indietro/Avanti)
  window.addEventListener('pageshow', () => {
    isNavigating = false;
    isStoriaNavigating = false;
    if (headerList) {
      headerList.classList.remove('is-transitioning');
    }
    document.documentElement.classList.remove(
      'storia-vt-forward',
      'storia-vt-back',
      'is-entering-storia',
      'is-entering-storia-back'
    );
    document.body.classList.remove('is-navigating', 'is-navigating-storia', 'is-navigating-storia-back');
    storiaPortals.forEach((portal) => portal.classList.remove('is-transitioning'));
    syncHeaderShortWidth();
    syncReadingProgress();
  });
})();
