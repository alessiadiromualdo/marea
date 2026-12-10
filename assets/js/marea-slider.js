(() => {
  function initMareaSlider(root = document) {
    const sliders = root.querySelectorAll('[data-marea-slider]');
    if (sliders.length === 0) {
      return;
    }

    sliders.forEach((slider) => {
      if (slider.dataset.mareaReady === '1') return;
      slider.dataset.mareaReady = '1';
      const viewport = slider.querySelector('[data-slider-viewport]');
    const captionEl = slider.querySelector('[data-slider-caption]');
    const slides = Array.from(slider.querySelectorAll('[data-slider-slide]'));
    const dots = Array.from(slider.querySelectorAll('[data-slider-dot]'));

    if (!viewport || slides.length === 0) {
      return;
    }

    let activeIndex = 0;
    let programmaticUntil = 0;
    let suppressClick = false;

    function applyActiveState(nextIndex) {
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
        captionEl.textContent = currentSlide.dataset.caption || '';
        captionEl.style.color = currentSlide.dataset.color || '#1A1D20';
      }
    }

    function getTrackMetrics() {
      const maxScrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const firstSlide = slides[0];
      const lastSlide = slides[slides.length - 1];
      const firstCenter = firstSlide.offsetLeft + firstSlide.offsetWidth / 2;
      const lastCenter = lastSlide.offsetLeft + lastSlide.offsetWidth / 2;
      return { maxScrollLeft, firstCenter, lastCenter };
    }

    function getTargetScrollLeft(index) {
      const { maxScrollLeft, firstCenter, lastCenter } = getTrackMetrics();
      if (maxScrollLeft <= 0 || slides.length <= 1 || index <= 0) return 0;
      if (index >= slides.length - 1) return maxScrollLeft;

      const span = lastCenter - firstCenter;
      if (span <= 0) return 0;

      const slide = slides[index];
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const ratio = (slideCenter - firstCenter) / span;
      return Math.min(maxScrollLeft, Math.max(0, ratio * maxScrollLeft));
    }

    function scrollToSlide(nextIndex, { animate = true } = {}) {
      applyActiveState(nextIndex);

      const targetSlide = slides[activeIndex];
      if (!targetSlide) return;

      const targetLeft = getTargetScrollLeft(activeIndex);

      programmaticUntil = Date.now() + (animate ? 600 : 50);
      viewport.scrollTo({
        left: targetLeft,
        behavior: animate ? 'smooth' : 'auto',
      });
    }

    // Click sui pallini di riferimento
    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => {
        scrollToSlide(index, { animate: true });
      });
    });

    // Click su un'immagine (ignorato se appena concluso un trascinamento)
    slides.forEach((slide, index) => {
      const trigger = slide.querySelector('[data-slider-trigger]');
      if (!trigger) return;

      trigger.addEventListener('click', (event) => {
        if (suppressClick) {
          event.preventDefault();
          return;
        }
        if (slides.length <= 1) return;
        if (index === activeIndex) {
          scrollToSlide(activeIndex + 1, { animate: true });
        } else {
          scrollToSlide(index, { animate: true });
        }
      });
    });

    // Trascinamento orizzontale con il mouse
    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let hasDragged = false;

    viewport.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      isPointerDown = true;
      hasDragged = false;
      startX = event.pageX;
      startScrollLeft = viewport.scrollLeft;
      programmaticUntil = 0;
    });

    window.addEventListener('mousemove', (event) => {
      if (!isPointerDown) return;
      const dx = event.pageX - startX;
      if (!hasDragged && Math.abs(dx) > 4) {
        hasDragged = true;
        viewport.classList.add('is-dragging');
      }
      if (hasDragged) {
        event.preventDefault();
        viewport.scrollLeft = startScrollLeft - dx;
      }
    });

    function endDrag() {
      if (!isPointerDown) return;
      isPointerDown = false;
      viewport.classList.remove('is-dragging');
      if (hasDragged) {
        suppressClick = true;
        setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
    }

    window.addEventListener('mouseup', endDrag);
    window.addEventListener('blur', endDrag);

    // Aggiornamento stato attivo durante lo scroll orizzontale (trackpad, touch, drag)
    let scrollRaf = null;
    viewport.addEventListener('scroll', () => {
      if (Date.now() < programmaticUntil) return;
      if (scrollRaf) cancelAnimationFrame(scrollRaf);

      scrollRaf = requestAnimationFrame(() => {
        const scrollLeft = viewport.scrollLeft;
        const { maxScrollLeft, firstCenter, lastCenter } = getTrackMetrics();

        let nextIndex = 0;
        if (maxScrollLeft <= 0 || slides.length <= 1) {
          nextIndex = 0;
        } else if (scrollLeft >= maxScrollLeft - 2) {
          nextIndex = slides.length - 1;
        } else {
          const progress = Math.min(1, Math.max(0, scrollLeft / maxScrollLeft));
          const focusX = firstCenter + progress * (lastCenter - firstCenter);

          let bestDist = Infinity;
          slides.forEach((slide, i) => {
            const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
            const dist = Math.abs(slideCenter - focusX);
            if (dist < bestDist) {
              bestDist = dist;
              nextIndex = i;
            }
          });
        }

        if (nextIndex !== activeIndex) {
          applyActiveState(nextIndex);
        }
      });
    }, { passive: true });

      applyActiveState(0);
    });
  }

  window.MareaInitSlider = initMareaSlider;
  initMareaSlider(document);
})();
