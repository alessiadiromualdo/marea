(() => {
  const headerList = document.querySelector('.site-header__list');
  if (!headerList) return;

  function syncHeaderShortWidth() {
    const activeItem = headerList.querySelector('.site-header__item.is-active');
    const shortItem = headerList.querySelector('.site-header__item:not(.is-active)');
    let shortWidth = null;

    if (activeItem && shortItem) {
      shortWidth = shortItem.getBoundingClientRect().width;
    } else {
      const headerWidth = headerList.getBoundingClientRect().width;
      const activeWidth = Math.min(710, window.innerWidth * 0.55);
      shortWidth = Math.max(0, (headerWidth - activeWidth) / 2);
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
})();
