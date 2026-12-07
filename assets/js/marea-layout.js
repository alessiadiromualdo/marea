(() => {
  const headerList = document.querySelector('.site-header__list');
  if (!headerList) return;

  const headerItems = Array.from(headerList.querySelectorAll('.site-header__item'));
  const inactiveCount = Math.max(1, headerItems.length - 1);
  headerList.style.setProperty('--header-inactive-count', String(inactiveCount));

  function syncHeaderShortWidth() {
    const headerWidth = headerList.getBoundingClientRect().width;
    const activeWidth = Math.min(710, window.innerWidth * 0.55);
    const shortWidth = Math.max(0, (headerWidth - activeWidth) / inactiveCount);

    if (shortWidth > 0) {
      document.documentElement.style.setProperty('--marea-header-short', `${shortWidth.toFixed(2)}px`);
    }
  }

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
  let isNavigating = false;
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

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

  // Transizione fluida bidirezionale (destra -> sinistra / sinistra -> destra) con animazione flex-basis
  const STORIA_TRANSITION_KEY = 'marea-storia-transition';
  const storiaPortals = Array.from(document.querySelectorAll('[data-storia-portal]'));
  const prefetchedUrls = new Set();
  let isStoriaNavigating = false;

  // Rimuove le classi di ingresso al termine dell'animazione (aggiunte pre-paint in <head>)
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

  // Sposta i portal direttamente in <body> così il transform di .site-main non altera mai position: fixed
  storiaPortals.forEach((portal) => {
    if (portal.parentElement !== document.body) {
      document.body.appendChild(portal);
    }

    const trigger = portal.querySelector('[data-storia-trigger]');
    if (!trigger) return;

    const side = portal.dataset.storiaSide === 'left' ? 'left' : 'right';

    trigger.addEventListener('mouseenter', () => prefetchUrl(trigger.href), { once: true });
    trigger.addEventListener('focus', () => prefetchUrl(trigger.href), { once: true });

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

      window.setTimeout(go, 450);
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

  // Ripristina lo stato se la pagina viene recuperata dalla bfcache (Indietro/Avanti)
  window.addEventListener('pageshow', () => {
    isNavigating = false;
    isStoriaNavigating = false;
    headerList.classList.remove('is-transitioning');
    document.documentElement.classList.remove('is-entering-storia', 'is-entering-storia-back');
    document.body.classList.remove('is-navigating', 'is-navigating-storia', 'is-navigating-storia-back');
    storiaPortals.forEach((portal) => portal.classList.remove('is-transitioning'));
    syncHeaderShortWidth();
  });
})();
