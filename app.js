(() => {
  'use strict';

  const THEMES = {
    cover: {
      bg: '#E7DEC9',
      ink: '#7E281B',
      muted: '#6C5547',
      accent: '#7E281B',
      hairline: 'rgba(126, 40, 27, 0.2)',
      btnBg: '#7E281B',
      btnFg: '#FAF5EC',
      plateRadius: '6px',
      plateBorder: 'rgba(126, 40, 27, 0.08)',
      plateBg: 'rgba(126, 40, 27, 0.06)',
      grainOpacity: '0.032',
      context: 'Dec 29 – Jan 2',
    },
    'wild-ones': {
      bg: '#E7DEC9',
      ink: '#7E281B',
      muted: '#6D5144',
      accent: '#8A2B1D',
      hairline: 'rgba(126, 40, 27, 0.2)',
      btnBg: '#8A2B1D',
      btnFg: '#FAF5EC',
      plateRadius: '6px',
      plateBorder: 'rgba(126, 40, 27, 0.1)',
      plateBg: 'rgba(126, 40, 27, 0.06)',
      grainOpacity: '0.032',
      context: 'South Congress',
    },
    'san-jose': {
      bg: '#F4EFE1',
      ink: '#3D3B35',
      muted: '#6B6959',
      accent: '#B83B2B',
      hairline: 'rgba(140, 138, 62, 0.36)',
      btnBg: '#B83B2B',
      btnFg: '#FAF7F0',
      plateRadius: '0px',
      plateBorder: 'rgba(140, 138, 62, 0.45)',
      plateBg: 'rgba(140, 138, 62, 0.08)',
      grainOpacity: '0.026',
      context: 'South Congress',
    },
    'still-austin': {
      bg: '#EFECE4',
      ink: '#171514',
      muted: '#615A52',
      accent: '#9E252B',
      hairline: 'rgba(158, 37, 43, 0.22)',
      btnBg: '#9E252B',
      btnFg: '#FBF9F5',
      plateRadius: '2px',
      plateBorder: 'rgba(23, 21, 20, 0.12)',
      plateBg: 'rgba(23, 21, 20, 0.06)',
      grainOpacity: '0.04',
      context: 'South Austin',
    },
    bathe: {
      bg: '#161514',
      ink: '#F5F2EC',
      muted: '#A8A298',
      accent: '#C6A46C',
      hairline: 'rgba(198, 164, 108, 0.25)',
      btnBg: '#C6A46C',
      btnFg: '#161514',
      plateRadius: '2px',
      plateBorder: 'rgba(198, 164, 108, 0.26)',
      plateBg: 'rgba(245, 242, 236, 0.05)',
      grainOpacity: '0.045',
      context: 'East Austin',
    },
    leona: {
      bg: '#FAF1E8',
      ink: '#29402B',
      muted: '#5E6B4F',
      accent: '#787D40',
      hairline: 'rgba(120, 125, 64, 0.3)',
      btnBg: '#29402B',
      btnFg: '#FAF1E8',
      plateRadius: '14px',
      plateBorder: 'rgba(120, 125, 64, 0.22)',
      plateBg: 'rgba(41, 64, 43, 0.06)',
      grainOpacity: '0.026',
      context: 'Sunset Valley',
    },
  };

  function init() {
    const gsap = window.gsap;
    const Observer = window.Observer;
    if (!gsap || !Observer) return;

    gsap.registerPlugin(Observer);

    const root = document.documentElement;
    const metaTheme = document.getElementById('meta-theme-color');
    const stage = document.getElementById('stage');
    const slides = Array.from(document.querySelectorAll('.slide'));
    const pips = Array.from(document.querySelectorAll('.pager-pip'));
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const startBtn = document.getElementById('start-btn');
    const homeBtn = document.getElementById('home-btn');
    const shareBtn = document.getElementById('share-btn');
    const contextEl = document.getElementById('topbar-context');
    const gestureHint = document.getElementById('gesture-hint');

    let currentIndex = 0;
    let activeTimeline = null;
    let themeTween = null;
    let coverBreath = null;
    let reduceMotion = false;
    let wheelCooldown = 0;
    let hasInteracted = false;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      reduceMotion = true;
      if (coverBreath) coverBreath.pause(0);
      return () => {
        reduceMotion = false;
      };
    });

    function getThemeForIndex(index) {
      const key = slides[index].dataset.theme || 'cover';
      return { key, tokens: THEMES[key] || THEMES.cover };
    }

    function applyTheme(index, immediate) {
      const { key, tokens } = getThemeForIndex(index);
      root.dataset.theme = key;
      root.style.setProperty('--plate-radius', tokens.plateRadius);
      root.style.setProperty('--plate-border', tokens.plateBorder);
      root.style.setProperty('--plate-bg', tokens.plateBg);
      root.style.setProperty('--grain-opacity', tokens.grainOpacity);

      if (metaTheme) metaTheme.setAttribute('content', tokens.bg);
      if (contextEl) contextEl.textContent = tokens.context;

      if (themeTween) themeTween.kill();

      const vars = {
        '--bg': tokens.bg,
        '--ink': tokens.ink,
        '--muted': tokens.muted,
        '--accent': tokens.accent,
        '--hairline': tokens.hairline,
        '--btn-bg': tokens.btnBg,
        '--btn-fg': tokens.btnFg,
        duration: immediate || reduceMotion ? 0 : 0.62,
        ease: 'power2.inOut',
      };

      if (immediate || reduceMotion) {
        gsap.set(root, {
          '--bg': tokens.bg,
          '--ink': tokens.ink,
          '--muted': tokens.muted,
          '--accent': tokens.accent,
          '--hairline': tokens.hairline,
          '--btn-bg': tokens.btnBg,
          '--btn-fg': tokens.btnFg,
        });
      } else {
        themeTween = gsap.to(root, vars);
      }
    }

    function preloadAdjacent(index) {
      [index - 1, index + 1, index + 2].forEach((idx) => {
        if (idx >= 0 && idx < slides.length) {
          const img = slides[idx].querySelector('img');
          if (img && img.loading === 'lazy') {
            img.loading = 'eager';
          }
        }
      });
    }

    function updateControls(index) {
      prevBtn.disabled = index === 0;
      nextBtn.textContent = index === slides.length - 1 ? 'Cover' : 'Next';
      nextBtn.setAttribute(
        'aria-label',
        index === slides.length - 1 ? 'Return to cover' : 'Next page'
      );

      pips.forEach((pip, i) => {
        const current = i === index;
        pip.classList.toggle('is-current', current);
        pip.setAttribute('aria-selected', current ? 'true' : 'false');
      });

      const slug = slides[index].dataset.slug;
      const targetHash = index === 0 ? '' : `#${slug}`;
      if (window.location.hash !== targetHash) {
        try {
          window.history.replaceState(null, '', targetHash || window.location.pathname);
        } catch {
          // Ignore in restricted history contexts
        }
      }
    }

    function syncCoverBreath(index) {
      const coverImg = slides[0].querySelector('.plate img');
      if (!coverImg) return;
      if (reduceMotion) {
        if (coverBreath) coverBreath.pause(0);
        return;
      }
      if (!coverBreath) {
        coverBreath = gsap.to(coverImg, {
          scale: 1.03,
          duration: 14,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        });
      }
      if (index === 0) {
        coverBreath.play();
      } else {
        coverBreath.pause();
      }
    }

    function goTo(targetIndex, { immediate = false } = {}) {
      const clamped = Math.max(0, Math.min(slides.length - 1, targetIndex));
      if (clamped === currentIndex && !immediate) return;

      if (!hasInteracted && clamped !== 0) {
        hasInteracted = true;
        if (gestureHint) {
          gsap.to(gestureHint, { autoAlpha: 0, duration: reduceMotion ? 0 : 0.25 });
        }
      }

      const outgoingIndex = currentIndex;
      const dir = clamped >= outgoingIndex ? 1 : -1;
      const outgoing = slides[outgoingIndex];
      const incoming = slides[clamped];

      if (activeTimeline) {
        activeTimeline.kill();
        // Ensure any previously animating slides are cleanly parked
        slides.forEach((s, idx) => {
          if (idx !== clamped && idx !== outgoingIndex) {
            s.hidden = true;
            s.classList.remove('is-active');
            gsap.set(s, { autoAlpha: 0 });
          }
        });
      }

      currentIndex = clamped;
      applyTheme(clamped, immediate);
      updateControls(clamped);
      preloadAdjacent(clamped);

      incoming.hidden = false;
      incoming.classList.add('is-active');

      const outPlateWrap = outgoing.querySelector('.plate-wrap');
      const outPlate = outgoing.querySelector('.plate');
      const outCopy = outgoing.querySelectorAll('[data-reveal]');

      const inPlateWrap = incoming.querySelector('.plate-wrap');
      const inPlate = incoming.querySelector('.plate');
      const inImg = incoming.querySelector('.plate img');
      const inCopy = incoming.querySelectorAll('[data-reveal]');

      if (outPlateWrap) gsap.set(outPlateWrap, { x: 0 });
      if (inPlateWrap) gsap.set(inPlateWrap, { x: 0 });

      if (immediate || reduceMotion) {
        if (outgoing !== incoming) {
          outgoing.classList.remove('is-active');
          outgoing.hidden = true;
          gsap.set(outgoing, { autoAlpha: 0 });
        }
        gsap.set(incoming, { autoAlpha: 1 });
        gsap.set([inPlate, inImg, inCopy], { clearProps: 'transform,opacity,visibility' });
        syncCoverBreath(clamped);
        return;
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          if (outgoing !== incoming) {
            outgoing.classList.remove('is-active');
            outgoing.hidden = true;
            gsap.set([outPlate, outCopy], { clearProps: 'transform,opacity,visibility' });
          }
          gsap.set(inPlate, { clearProps: 'transform' });
          if (clamped !== 0) {
            gsap.set(inImg, { clearProps: 'transform' });
          }
          syncCoverBreath(clamped);
        },
      });

      activeTimeline = tl;

      // Outgoing exits softly
      if (outgoing !== incoming) {
        tl.to(
          outCopy,
          {
            y: -8 * dir,
            autoAlpha: 0,
            duration: 0.24,
            stagger: 0.02,
            ease: 'power2.in',
          },
          0
        ).to(
          outPlate,
          {
            xPercent: -6 * dir,
            scale: 0.985,
            autoAlpha: 0,
            duration: 0.36,
            ease: 'power2.inOut',
          },
          0
        ).set(outgoing, { autoAlpha: 0 }, 0.36);
      }

      // Incoming settles into the exact architectural slot
      tl.set(incoming, { autoAlpha: 1 }, 0.08)
        .fromTo(
          inPlate,
          { xPercent: 5 * dir, scale: 1.015, autoAlpha: 0 },
          { xPercent: 0, scale: 1, autoAlpha: 1, duration: 0.62, ease: 'power3.out' },
          0.1
        )
        .fromTo(
          inImg,
          { scale: 1.05 },
          { scale: 1, duration: 0.85, ease: 'power2.out' },
          0.1
        )
        .fromTo(
          inCopy,
          { y: 14, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.54,
            stagger: 0.055,
            ease: 'power3.out',
          },
          0.18
        );
    }

    function next() {
      if (currentIndex < slides.length - 1) {
        goTo(currentIndex + 1);
      } else {
        goTo(0);
      }
    }

    function prev() {
      if (currentIndex > 0) {
        goTo(currentIndex - 1);
      }
    }

    // Button controls
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    if (startBtn) startBtn.addEventListener('click', () => goTo(1));
    if (homeBtn) homeBtn.addEventListener('click', () => goTo(0));

    pips.forEach((pip) => {
      pip.addEventListener('click', () => {
        const idx = Number(pip.dataset.go);
        if (!Number.isNaN(idx)) goTo(idx);
      });
    });

    // Share button for WeChat / iMessage
    if (shareBtn) {
      let resetTimer = null;
      shareBtn.addEventListener('click', async () => {
        const shareUrl = window.location.origin + window.location.pathname;
        const shareData = {
          title: 'things to do in Austin',
          text: 'Dec 29 – Jan 2 · Five Austin stops, in order.',
          url: shareUrl,
        };
        try {
          if (navigator.share) {
            await navigator.share(shareData);
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
        } catch {
          const input = document.createElement('input');
          input.value = shareUrl;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
        }
        shareBtn.textContent = 'Copied';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          shareBtn.textContent = 'Share';
        }, 1800);
      });
    }

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (currentIndex < slides.length - 1) goTo(currentIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(slides.length - 1);
      }
    });

    // Gesture & tactile drag feedback using GSAP Observer + quickTo
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDeltaX = 0;
    let isHorizontalDrag = false;
    let didDrag = false;
    let plateXTo = null;

    function attachPlateQuickTo() {
      const activePlate = slides[currentIndex].querySelector('.plate-wrap');
      if (!activePlate || reduceMotion) {
        plateXTo = null;
        return;
      }
      plateXTo = gsap.quickTo(activePlate, 'x', { duration: 0.16, ease: 'power2.out' });
    }

    Observer.create({
      target: stage,
      type: 'touch,pointer',
      dragMinimum: 6,
      onPress: (self) => {
        if (self.event.target && self.event.target.closest('a, button')) return;
        dragStartX = self.x;
        dragStartY = self.y;
        dragDeltaX = 0;
        isHorizontalDrag = false;
        didDrag = false;
        attachPlateQuickTo();
      },
      onDrag: (self) => {
        if (self.event.target && self.event.target.closest('a, button')) return;
        const dx = self.x - dragStartX;
        const dy = self.y - dragStartY;

        if (!isHorizontalDrag && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          isHorizontalDrag = true;
          didDrag = true;
        }

        if (isHorizontalDrag) {
          dragDeltaX = dx;
          // Damp at boundaries so edges feel tactile
          const atEdge = (currentIndex === 0 && dx > 0) || (currentIndex === slides.length - 1 && dx < 0);
          const factor = atEdge ? 0.08 : 0.22;
          const clampedX = Math.max(-42, Math.min(42, dx * factor));
          if (plateXTo) plateXTo(clampedX);
        }
      },
      onRelease: () => {
        if (!isHorizontalDrag) return;
        const activePlate = slides[currentIndex].querySelector('.plate-wrap');
        const threshold = 44;

        if (dragDeltaX < -threshold && currentIndex < slides.length - 1) {
          goTo(currentIndex + 1);
        } else if (dragDeltaX > threshold && currentIndex > 0) {
          goTo(currentIndex - 1);
        } else if (activePlate && !reduceMotion) {
          gsap.to(activePlate, { x: 0, duration: 0.35, ease: 'power3.out' });
        }

        isHorizontalDrag = false;
        setTimeout(() => {
          didDrag = false;
        }, 60);
      },
    });

    // Subtle trackpad horizontal swipe support on desktop
    Observer.create({
      target: stage,
      type: 'wheel',
      tolerance: 24,
      onChangeX: (self) => {
        const now = Date.now();
        if (now - wheelCooldown < 560) return;
        if (Math.abs(self.deltaX) > Math.abs(self.deltaY) * 1.4 && Math.abs(self.deltaX) > 26) {
          wheelCooldown = now;
          if (self.deltaX > 0 && currentIndex < slides.length - 1) {
            goTo(currentIndex + 1);
          } else if (self.deltaX < 0 && currentIndex > 0) {
            goTo(currentIndex - 1);
          }
        }
      },
    });

    // Tap on the visual plate: left third goes back, right two-thirds advances
    slides.forEach((slide) => {
      const tapStage = slide.querySelector('[data-tap-stage]');
      if (!tapStage) return;
      tapStage.addEventListener('click', (e) => {
        if (didDrag) return;
        const rect = tapStage.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (currentIndex === 0) {
          goTo(1);
        } else if (relX < 0.32) {
          prev();
        } else if (currentIndex < slides.length - 1) {
          goTo(currentIndex + 1);
        }
      });
    });

    // Support direct hash links (#wild-ones, #san-jose, etc.)
    function resolveInitialIndex() {
      const hash = window.location.hash.replace(/^#/, '').trim();
      if (!hash) return 0;
      const found = slides.findIndex((s) => s.dataset.slug === hash);
      return found >= 0 ? found : 0;
    }

    window.addEventListener('hashchange', () => {
      const idx = resolveInitialIndex();
      if (idx !== currentIndex) goTo(idx);
    });

    // Initial arrival entrance
    const initialIndex = resolveInitialIndex();
    slides.forEach((s, i) => {
      if (i === initialIndex) {
        s.hidden = false;
        s.classList.add('is-active');
      } else {
        s.hidden = true;
        s.classList.remove('is-active');
      }
    });

    currentIndex = initialIndex;
    applyTheme(initialIndex, true);
    updateControls(initialIndex);
    preloadAdjacent(initialIndex);

    const firstSlide = slides[initialIndex];
    const firstPlate = firstSlide.querySelector('.plate');
    const firstImg = firstSlide.querySelector('.plate img');
    const firstCopy = firstSlide.querySelectorAll('[data-reveal]');

    if (reduceMotion) {
      gsap.set(firstSlide, { autoAlpha: 1 });
    } else {
      const intro = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => syncCoverBreath(initialIndex),
      });
      intro
        .set(firstSlide, { autoAlpha: 1 })
        .fromTo(firstPlate, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.72 }, 0.04)
        .fromTo(firstImg, { scale: 1.045 }, { scale: 1, duration: 0.95, ease: 'power2.out' }, 0.04)
        .fromTo(
          firstCopy,
          { y: 16, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.62, stagger: 0.075 },
          0.16
        );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
