/* ==========================================================================
   Marea — Layer Binari Interattivi (5 pallini 26x26 con etichetta 14px a sinistra)
   Selezione multipla indipendente: al click il pallino si riempie e mostra l'etichetta
   ========================================================================== */

(() => {
  function initMareaLayers(root = document) {
    const groups = root.querySelectorAll('.block-layers');
    if (!groups.length) return;

    groups.forEach((group) => {
      if (group.dataset.mareaReady === '1') return;
      group.dataset.mareaReady = '1';
      const toggleBtn = group.querySelector('[data-layers-toggle]');
      const items = Array.from(group.querySelectorAll('.block-layers__item'));

      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          const isOpen = group.classList.toggle('is-open');
          toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (isOpen) {
            document.body.classList.remove('is-story-index-open');
            document.querySelectorAll('.block-story-index.is-open').forEach((indexEl) => {
              indexEl.classList.remove('is-open');
              const indexToggle = indexEl.querySelector('[data-story-index-toggle]');
              if (indexToggle) {
                indexToggle.setAttribute('aria-expanded', 'false');
                indexToggle.setAttribute('aria-label', 'Apri indice della storia');
              }
            });
          }
        });
      }

    items.forEach((item) => {
      const btn = item.querySelector('.block-layers__dot');
      const label = item.querySelector('.block-layers__label');
      if (!btn) return;

      btn.addEventListener('click', () => {
        const isActive = item.classList.toggle('is-active');
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        if (label) {
          label.setAttribute('aria-hidden', isActive ? 'false' : 'true');
        }

        const activeLayers = items
          .filter((el) => el.classList.contains('is-active'))
          .map((el) => el.dataset.layer);

        group.dispatchEvent(
          new CustomEvent('marea:layers-change', {
            bubbles: true,
            detail: {
              activeLayers,
              toggledLayer: item.dataset.layer || '',
              toggledOn: isActive,
            },
          })
        );
      });
      });
    });
  }

  window.MareaInitLayers = initMareaLayers;
  initMareaLayers(document);
})();
