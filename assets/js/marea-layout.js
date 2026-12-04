(() => {
  const headerList = document.querySelector('.site-header__list');
  if (!headerList) return;

  const headerItems = Array.from(headerList.querySelectorAll('.site-header__item'));
  const inactiveCount = Math.max(1, headerItems.length - 1);
  headerList.style.setProperty('--header-inactive-count', String(inactiveCount));

  function syncHeaderShortWidth() {
    const activeItem = headerList.querySelector('.site-header__item.is-active');
    const shortItem = headerList.querySelector('.site-header__item:not(.is-active)');
    let shortWidth = null;

    if (activeItem && shortItem) {
      shortWidth = shortItem.getBoundingClientRect().width;
    } else {
      const headerWidth = headerList.getBoundingClientRect().width;
      const activeWidth = Math.min(710, window.innerWidth * 0.55);
      shortWidth = Math.max(0, (headerWidth - activeWidth) / inactiveCount);
    }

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

  // Ripristina lo stato se la pagina viene recuperata dalla bfcache (Indietro/Avanti)
  window.addEventListener('pageshow', () => {
    isNavigating = false;
    document.body.classList.remove('is-navigating');
  });
})();
