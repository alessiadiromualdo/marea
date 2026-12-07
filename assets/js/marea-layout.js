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

  // Transizione fluida da destra a sinistra verso "MAREA - STORIA" (animazione flex-basis)
  const STORIA_TRANSITION_KEY = 'marea-storia-transition';
  const storiaPortal = document.querySelector('[data-storia-portal]');
  const storiaTrigger = document.querySelector('[data-storia-trigger]');
  let isStoriaNavigating = false;
  let storiaPrefetched = false;

  try {
    const ts = Number(sessionStorage.getItem(STORIA_TRANSITION_KEY) || 0);
    if (ts && Date.now() - ts < 3000) {
      sessionStorage.removeItem(STORIA_TRANSITION_KEY);
      if (!reduceMotionQuery.matches) {
        document.body.classList.add('is-entering-storia');
        const mainEl = document.querySelector('.site-main');
        if (mainEl) {
          mainEl.addEventListener(
            'animationend',
            () => {
              document.body.classList.remove('is-entering-storia');
            },
            { once: true }
          );
        }
      }
    }
  } catch {
    // Ignora eventuali restrizioni su sessionStorage
  }

  function prefetchStoria(url) {
    if (storiaPrefetched || !url) return;
    storiaPrefetched = true;
    const prefetch = document.createElement('link');
    prefetch.rel = 'prefetch';
    prefetch.href = url;
    document.head.appendChild(prefetch);
  }

  if (storiaPortal && storiaTrigger) {
    storiaTrigger.addEventListener('mouseenter', () => prefetchStoria(storiaTrigger.href), { once: true });
    storiaTrigger.addEventListener('focus', () => prefetchStoria(storiaTrigger.href), { once: true });

    storiaTrigger.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        storiaTrigger.target === '_blank' ||
        reduceMotionQuery.matches
      ) {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(storiaTrigger.href, window.location.href);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) {
        return;
      }

      event.preventDefault();
      if (isStoriaNavigating) return;
      isStoriaNavigating = true;

      prefetchStoria(targetUrl.href);

      try {
        sessionStorage.setItem(STORIA_TRANSITION_KEY, String(Date.now()));
      } catch {
        // Ignora eventuali restrizioni su sessionStorage
      }

      let navigated = false;
      const go = () => {
        if (navigated) return;
        navigated = true;
        window.location.assign(targetUrl.href);
      };

      const onTransitionEnd = (e) => {
        if (e.target === storiaTrigger && e.propertyName === 'flex-basis') {
          storiaTrigger.removeEventListener('transitionend', onTransitionEnd);
          go();
        }
      };

      storiaTrigger.addEventListener('transitionend', onTransitionEnd);

      requestAnimationFrame(() => {
        storiaPortal.classList.add('is-transitioning');
        document.body.classList.add('is-navigating-storia');
      });

      window.setTimeout(go, 620);
    });
  }

  // Ripristina lo stato se la pagina viene recuperata dalla bfcache (Indietro/Avanti)
  window.addEventListener('pageshow', () => {
    isNavigating = false;
    isStoriaNavigating = false;
    headerList.classList.remove('is-transitioning');
    document.body.classList.remove('is-navigating', 'is-navigating-storia', 'is-entering-storia');
    if (storiaPortal) {
      storiaPortal.classList.remove('is-transitioning');
    }
    syncHeaderShortWidth();
  });
})();
