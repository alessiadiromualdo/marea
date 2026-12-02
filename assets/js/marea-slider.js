(() => {
  const sliders = document.querySelectorAll('[data-marea-slider]');
  if (sliders.length === 0) {
    return;
  }

  sliders.forEach((slider) => {
    const track = slider.querySelector('[data-slider-track]');
    const captionEl = slider.querySelector('[data-slider-caption]');
    const slides = Array.from(slider.querySelectorAll('[data-slider-slide]'));
    const dots = Array.from(slider.querySelectorAll('[data-slider-dot]'));

    if (!track || slides.length === 0) {
      return;
    }

    let activeIndex = 0;

    function updatePosition({ animate = true } = {}) {
      const targetSlide = slides[activeIndex];
      if (!targetSlide) return;

      const offset = targetSlide.offsetLeft;
      if (!animate) {
        const prevTransition = track.style.transition;
        track.style.transition = 'none';
        track.style.transform = `translate3d(-${offset}px, 0, 0)`;
        void track.offsetWidth;
        track.style.transition = prevTransition;
      } else {
        track.style.transform = `translate3d(-${offset}px, 0, 0)`;
      }
    }

    function setActiveSlide(nextIndex, { animate = true } = {}) {
      const total = slides.length;
      activeIndex = ((nextIndex % total) + total) % total;

      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === activeIndex);
      });

      dots.forEach((dot, i) => {
        const active = i === activeIndex;
        dot.classList.toggle('is-active', active);
        if (active) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });

      const currentSlide = slides[activeIndex];
      if (captionEl && currentSlide) {
        const nextCaption = currentSlide.dataset.caption || '';
        const nextColor = currentSlide.dataset.captionColor || '#1A1D20';
        captionEl.textContent = nextCaption;
        captionEl.style.color = nextColor;
      }

      updatePosition({ animate });
    }

    // Scorrimento da destra verso sinistra attivato esclusivamente cliccando su un'immagine
    slides.forEach((slide, index) => {
      const trigger = slide.querySelector('[data-slider-trigger]');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        if (slides.length <= 1) return;
        if (index === activeIndex) {
          setActiveSlide(activeIndex + 1, { animate: true });
        } else {
          setActiveSlide(index, { animate: true });
        }
      });
    });

    // Ricalcola l'offset quando le immagini terminano il caricamento o al resize finestra
    slides.forEach((slide) => {
      const img = slide.querySelector('img');
      if (img && !img.complete) {
        img.addEventListener('load', () => updatePosition({ animate: false }), { once: true });
      }
    });

    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => updatePosition({ animate: false }));
    });

    setActiveSlide(0, { animate: false });
  });
})();
