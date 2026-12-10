(() => {
  'use strict';

  function initHeroScrollFade() {
    const hero = document.querySelector('.hero');
    const heroMedia = hero ? hero.querySelector('.hero-media') : null;
    const heroInner = hero ? hero.querySelector('.hero-inner') : null;
    if (!hero || !heroMedia || !heroInner) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const height = Math.max(280, hero.offsetHeight);
      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const textFade = Math.max(0, Math.min(1, 1 - y / (height * 0.56)));
      const mediaFade = Math.max(0, Math.min(1, 1 - Math.max(0, y - height * 0.08) / (height * 0.72)));

      heroInner.style.opacity = textFade.toFixed(3);
      heroInner.style.pointerEvents = textFade < 0.12 ? 'none' : '';
      heroMedia.style.opacity = mediaFade.toFixed(3);

      if (!reduceMotion) {
        const shift = Math.min(36, (y / height) * 44);
        const scale = 1 + Math.min(0.035, (y / height) * 0.045);
        heroInner.style.transform = `translate3d(0, ${-shift.toFixed(1)}px, 0)`;
        heroMedia.style.transform = `scale(${scale.toFixed(4)})`;
      } else {
        heroInner.style.transform = '';
        heroMedia.style.transform = '';
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  function initReveals() {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (items.length === 0) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        let batchIndex = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (!el.style.getPropertyValue('--reveal-delay')) {
            el.style.setProperty('--reveal-delay', `${Math.min(batchIndex * 45, 220)}ms`);
            batchIndex += 1;
          }
          el.classList.add('is-visible');
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.06 }
    );

    items.forEach((el) => io.observe(el));
  }

  function initFilters() {
    const buttons = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
    const cards = Array.from(document.querySelectorAll('.gallery .card[data-category]'));
    if (buttons.length === 0 || cards.length === 0) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

        cards.forEach((card) => {
          const matches = filter === 'all' || card.dataset.category === filter;
          card.hidden = !matches;
          if (matches) {
            card.classList.add('is-visible');
          }
        });
      });
    });
  }

  async function downloadImage(src, filename, triggerBtn) {
    if (!src) return;
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error('Fetch failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      const a = document.createElement('a');
      a.href = src;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    if (triggerBtn) {
      triggerBtn.classList.add('is-saved');
      const label = triggerBtn.querySelector('.hud-btn-label');
      const prevText = label ? label.textContent : null;
      if (label) label.textContent = 'Сохранено';
      clearTimeout(triggerBtn._saveTimer);
      triggerBtn._saveTimer = setTimeout(() => {
        triggerBtn.classList.remove('is-saved');
        if (label && prevText !== null) label.textContent = prevText;
      }, 1400);
    }
  }

  function initProjectViewer() {
    const slides = Array.from(document.querySelectorAll('.slide'));
    if (slides.length === 0) return;

    const stageViewport = document.querySelector('.stage-viewport');
    const stageCounter = document.getElementById('stage-counter');
    const stageDownloadBtn = document.getElementById('stage-download');
    const stageExpandBtn = document.getElementById('stage-expand');
    const thumbs = Array.from(document.querySelectorAll('.thumb-btn'));
    const projectMatch = window.location.pathname.match(/project(\d+)/);
    const projectNum = projectMatch ? projectMatch[1] : '1';

    let currentIndex = Math.max(0, slides.findIndex((s) => s.classList.contains('active')));
    let isOpen = false;
    let lastFocused = null;

    // Lightbox elements
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCanvas = document.getElementById('lightbox-canvas');
    const lbCounter = document.getElementById('lightbox-counter');
    const lbZoomReadout = document.getElementById('lightbox-zoom');
    const lbDownloadBtn = document.getElementById('lightbox-download');
    const lbCloseBtn = document.getElementById('lightbox-close');
    const lbPrevBtn = document.getElementById('lightbox-prev');
    const lbNextBtn = document.getElementById('lightbox-next');
    const lbZoomInBtn = document.getElementById('lightbox-zoom-in');
    const lbZoomOutBtn = document.getElementById('lightbox-zoom-out');
    const lbZoomResetBtn = document.getElementById('lightbox-zoom-reset');

    // Zoom & pan state
    let scale = 1;
    let panX = 0;
    let panY = 0;
    const MIN_SCALE = 1;
    const MAX_SCALE = 5;

    const getFilename = (index) => {
      const src = slides[index].getAttribute('src') || `image-${index + 1}.jpeg`;
      const base = src.split('/').pop().split('?')[0];
      return `bulat-project-${projectNum}-${base}`;
    };

    const filmstrip = document.querySelector('.filmstrip');
    const syncUI = () => {
      slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === currentIndex);
      });
      thumbs.forEach((thumb, i) => {
        const active = i === currentIndex;
        thumb.setAttribute('aria-current', String(active));
        if (active && filmstrip) {
          const targetLeft = thumb.offsetLeft - (filmstrip.clientWidth - thumb.offsetWidth) / 2;
          filmstrip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
      });
      const countLabel = `${currentIndex + 1} / ${slides.length}`;
      if (stageCounter) stageCounter.textContent = countLabel;
      if (lbCounter) lbCounter.textContent = countLabel;

      if (isOpen && lbImg) {
        const activeSlide = slides[currentIndex];
        lbImg.src = activeSlide.src;
        lbImg.alt = activeSlide.alt || `Кадр ${currentIndex + 1}`;
      }
    };

    const clampPan = (nextScale, nextX, nextY) => {
      if (!lbCanvas || !lbImg || nextScale <= 1.001) return { x: 0, y: 0 };
      const cw = lbCanvas.clientWidth;
      const ch = lbCanvas.clientHeight;
      const iw = lbImg.offsetWidth * nextScale;
      const ih = lbImg.offsetHeight * nextScale;
      const maxX = Math.max(0, (iw - cw) / 2 + 24);
      const maxY = Math.max(0, (ih - ch) / 2 + 24);
      return {
        x: Math.min(maxX, Math.max(-maxX, nextX)),
        y: Math.min(maxY, Math.max(-maxY, nextY)),
      };
    };

    const applyTransform = (animate = false) => {
      if (!lbImg || !lbCanvas) return;
      lbImg.classList.toggle('is-animating', animate);
      lbImg.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
      lbCanvas.classList.toggle('is-fit', scale <= 1.01);
      if (lbZoomReadout) {
        lbZoomReadout.textContent = `${Math.round(scale * 100)}%`;
      }
    };

    const setZoom = (targetScale, clientX = null, clientY = null, animate = true) => {
      const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, targetScale));
      if (nextScale === scale && nextScale !== 1) return;

      if (nextScale <= 1.01) {
        scale = 1;
        panX = 0;
        panY = 0;
        applyTransform(animate);
        return;
      }

      if (clientX !== null && clientY !== null && lbCanvas) {
        const rect = lbCanvas.getBoundingClientRect();
        const cx = clientX - (rect.left + rect.width / 2);
        const cy = clientY - (rect.top + rect.height / 2);
        const ratio = nextScale / scale;
        const rawX = cx - (cx - panX) * ratio;
        const rawY = cy - (cy - panY) * ratio;
        const clamped = clampPan(nextScale, rawX, rawY);
        scale = nextScale;
        panX = clamped.x;
        panY = clamped.y;
      } else {
        const clamped = clampPan(nextScale, panX * (nextScale / scale), panY * (nextScale / scale));
        scale = nextScale;
        panX = clamped.x;
        panY = clamped.y;
      }
      applyTransform(animate);
    };

    const resetZoom = (animate = true) => setZoom(1, null, null, animate);

    const goToSlide = (nextIndex) => {
      currentIndex = ((nextIndex % slides.length) + slides.length) % slides.length;
      resetZoom(false);
      syncUI();
    };

    window.changeSlide = (delta) => goToSlide(currentIndex + delta);

    const openLightbox = (index = currentIndex) => {
      if (!lightbox) return;
      lastFocused = document.activeElement;
      currentIndex = index;
      isOpen = true;
      resetZoom(false);
      syncUI();
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.documentElement.style.overflow = 'hidden';
      if (lbCloseBtn) lbCloseBtn.focus({ preventScroll: true });
    };

    const closeLightbox = () => {
      if (!lightbox || !isOpen) return;
      isOpen = false;
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.documentElement.style.overflow = '';
      resetZoom(false);
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus({ preventScroll: true });
      }
    };

    // Inline stage click & buttons
    slides.forEach((slide, i) => {
      slide.addEventListener('click', () => openLightbox(i));
    });

    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => goToSlide(i));
    });

    if (stageExpandBtn) {
      stageExpandBtn.addEventListener('click', () => openLightbox(currentIndex));
    }

    if (stageDownloadBtn) {
      stageDownloadBtn.addEventListener('click', () => {
        downloadImage(slides[currentIndex].src, getFilename(currentIndex), stageDownloadBtn);
      });
    }

    // Inline swipe support
    if (stageViewport) {
      let inlineStartX = 0;
      let inlineStartY = 0;
      let inlineTracking = false;

      stageViewport.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        inlineStartX = e.clientX;
        inlineStartY = e.clientY;
        inlineTracking = true;
      });

      stageViewport.addEventListener('pointerup', (e) => {
        if (!inlineTracking) return;
        inlineTracking = false;
        const dx = e.clientX - inlineStartX;
        const dy = e.clientY - inlineStartY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          goToSlide(currentIndex + (dx < 0 ? 1 : -1));
        }
      });
    }

    // Lightbox controls
    if (lbCloseBtn) lbCloseBtn.addEventListener('click', closeLightbox);
    if (lbPrevBtn) lbPrevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
    if (lbNextBtn) lbNextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
    if (lbZoomInBtn) lbZoomInBtn.addEventListener('click', () => setZoom(scale * 1.35));
    if (lbZoomOutBtn) lbZoomOutBtn.addEventListener('click', () => setZoom(scale / 1.35));
    if (lbZoomResetBtn) lbZoomResetBtn.addEventListener('click', () => resetZoom(true));
    if (lbDownloadBtn) {
      lbDownloadBtn.addEventListener('click', () => {
        downloadImage(slides[currentIndex].src, getFilename(currentIndex), lbDownloadBtn);
      });
    }

    // Lightbox scrollable zoom + direct manipulation pan/pinch/swipe
    if (lbCanvas) {
      lbCanvas.addEventListener(
        'wheel',
        (e) => {
          if (!isOpen) return;
          e.preventDefault();
          const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
          setZoom(scale * factor, e.clientX, e.clientY, false);
        },
        { passive: false }
      );

      // Double click toggles 1x <-> 2.5x at pointer
      lbCanvas.addEventListener('dblclick', (e) => {
        if (!isOpen) return;
        if (scale > 1.05) resetZoom(true);
        else setZoom(2.5, e.clientX, e.clientY, true);
      });

      const activePointers = new Map();
      let dragStartX = 0;
      let dragStartY = 0;
      let startPanX = 0;
      let startPanY = 0;
      let dragStartTime = 0;
      let swipeDx = 0;
      let swipeDy = 0;
      let pinchStartDist = 0;
      let pinchStartScale = 1;
      let moved = false;

      const getPinchInfo = () => {
        const pts = Array.from(activePointers.values());
        const dx = pts[0].x - pts[1].x;
        const dy = pts[0].y - pts[1].y;
        return {
          dist: Math.hypot(dx, dy),
          cx: (pts[0].x + pts[1].x) / 2,
          cy: (pts[0].y + pts[1].y) / 2,
        };
      };

      lbCanvas.addEventListener('pointerdown', (e) => {
        if (!isOpen) return;
        lbCanvas.setPointerCapture(e.pointerId);
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        moved = false;

        if (activePointers.size === 1) {
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          startPanX = panX;
          startPanY = panY;
          dragStartTime = performance.now();
          swipeDx = 0;
          swipeDy = 0;
          lbCanvas.classList.add('is-dragging');
        } else if (activePointers.size === 2) {
          const info = getPinchInfo();
          pinchStartDist = info.dist || 1;
          pinchStartScale = scale;
        }
      });

      lbCanvas.addEventListener('pointermove', (e) => {
        if (!isOpen || !activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 2) {
          const info = getPinchInfo();
          setZoom(pinchStartScale * (info.dist / pinchStartDist), info.cx, info.cy, false);
          moved = true;
          return;
        }

        if (activePointers.size === 1) {
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          if (Math.hypot(dx, dy) > 4) moved = true;

          if (scale > 1.01) {
            const clamped = clampPan(scale, startPanX + dx, startPanY + dy);
            panX = clamped.x;
            panY = clamped.y;
            applyTransform(false);
          } else {
            swipeDx = dx;
            swipeDy = dy;
            if (lbImg) {
              lbImg.classList.remove('is-animating');
              lbImg.style.transform = `translate3d(${dx * 0.6}px, ${Math.max(0, dy) * 0.4}px, 0) scale(1)`;
            }
          }
        }
      });

      const endPointer = (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        lbCanvas.classList.remove('is-dragging');

        if (activePointers.size === 0 && scale <= 1.01) {
          const elapsed = Math.max(1, performance.now() - dragStartTime);
          const vx = Math.abs(swipeDx) / elapsed;
          const vy = swipeDy / elapsed;

          if (Math.abs(swipeDx) > 55 || (vx > 0.35 && Math.abs(swipeDx) > 20)) {
            goToSlide(currentIndex + (swipeDx < 0 ? 1 : -1));
          } else if (swipeDy > 95 || vy > 0.45) {
            closeLightbox();
          } else {
            applyTransform(true);
          }

          if (!moved && e.target === lbCanvas) {
            closeLightbox();
          }
        }
      };

      lbCanvas.addEventListener('pointerup', endPointer);
      lbCanvas.addEventListener('pointercancel', endPointer);
    }

    // Layout-independent keyboard shortcuts (works on EN & RU layouts!)
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
        case 'KeyJ':
        case 'KeyP':
          e.preventDefault();
          goToSlide(currentIndex - 1);
          break;
        case 'ArrowRight':
        case 'KeyD':
        case 'KeyL':
        case 'KeyN':
          e.preventDefault();
          goToSlide(currentIndex + 1);
          break;
        case 'KeyF':
          e.preventDefault();
          if (isOpen) closeLightbox();
          else openLightbox(currentIndex);
          break;
        case 'KeyE':
          e.preventDefault();
          downloadImage(slides[currentIndex].src, getFilename(currentIndex), isOpen ? lbDownloadBtn : stageDownloadBtn);
          break;
        case 'KeyW':
        case 'Equal':
        case 'NumpadAdd':
          if (isOpen) {
            e.preventDefault();
            setZoom(scale * 1.3);
          } else if (e.code === 'KeyW') {
            e.preventDefault();
            openLightbox(currentIndex);
            setZoom(1.6);
          }
          break;
        case 'KeyS':
        case 'Minus':
        case 'NumpadSubtract':
          if (isOpen) {
            e.preventDefault();
            setZoom(scale / 1.3);
          }
          break;
        case 'KeyR':
        case 'Digit0':
        case 'Numpad0':
          if (isOpen) {
            e.preventDefault();
            resetZoom(true);
          }
          break;
        case 'Escape':
          if (isOpen) {
            e.preventDefault();
            closeLightbox();
          }
          break;
        default:
          break;
      }
    });

    syncUI();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroScrollFade();
    initReveals();
    initFilters();
    initProjectViewer();
  });
})();
