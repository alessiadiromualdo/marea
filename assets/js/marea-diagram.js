(() => {
  function initMareaDiagram(root = document) {
    const diagrams = root.querySelectorAll('[data-marea-diagram]');
    if (diagrams.length === 0) return;

    diagrams.forEach((container) => {
      if (container.dataset.mareaReady === '1') return;
      container.dataset.mareaReady = '1';
      const stage = container.querySelector('[data-diagram-stage]');
    if (!stage) return;

    function fitDiagram() {
      stage.style.transform = 'scale(1)';
      const naturalW = stage.scrollWidth;
      const naturalH = stage.scrollHeight;
      const availW = container.clientWidth;

      if (!naturalW || !naturalH || !availW) return;

      const scale = Math.min(1, availW / naturalW);
      stage.style.transform = `scale(${scale})`;
      stage.style.transformOrigin = 'top center';
      container.style.height = `${Math.ceil(naturalH * scale)}px`;
    }

    fitDiagram();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitDiagram);
    }

    let raf = null;
    window.addEventListener('resize', () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fitDiagram);
    });

      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(fitDiagram);
        ro.observe(container);
      }
    });
  }

  window.MareaInitDiagram = initMareaDiagram;
  initMareaDiagram(document);
})();
