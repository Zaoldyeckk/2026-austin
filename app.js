(() => {
  'use strict';

  const THEMES = {
    cover: {
      bg: '#E7DEC9',
      ink: '#7E281B',
      muted: '#6C5547',
      accent: '#7E281B',
      hairline: 'rgba(126, 40, 27, 0.2)',
      surface: 'rgba(126, 40, 27, 0.06)',
      grainOpacity: '0.032',
      context: 'Dec 29 – Jan 2',
    },
    'wild-ones': {
      bg: '#E7DEC9',
      ink: '#7E281B',
      muted: '#6D5144',
      accent: '#8A2B1D',
      hairline: 'rgba(126, 40, 27, 0.2)',
      surface: 'rgba(126, 40, 27, 0.06)',
      grainOpacity: '0.032',
      context: 'South Congress',
    },
    'san-jose': {
      bg: '#F4EFE1',
      ink: '#3D3B35',
      muted: '#6B6959',
      accent: '#B83B2B',
      hairline: 'rgba(140, 138, 62, 0.42)',
      surface: 'rgba(140, 138, 62, 0.08)',
      grainOpacity: '0.026',
      context: 'South Congress',
    },
    'still-austin': {
      bg: '#EFECE4',
      ink: '#171514',
      muted: '#615A52',
      accent: '#9E252B',
      hairline: 'rgba(158, 37, 43, 0.24)',
      surface: 'rgba(23, 21, 20, 0.06)',
      grainOpacity: '0.04',
      context: 'South Austin',
    },
    bathe: {
      bg: '#161514',
      ink: '#F5F2EC',
      muted: '#A8A298',
      accent: '#C6A46C',
      hairline: 'rgba(198, 164, 108, 0.26)',
      surface: 'rgba(245, 242, 236, 0.05)',
      grainOpacity: '0.045',
      context: 'East Austin',
    },
    leona: {
      bg: '#FAF1E8',
      ink: '#29402B',
      muted: '#5E6B4F',
      accent: '#787D40',
      hairline: 'rgba(120, 125, 64, 0.3)',
      surface: 'rgba(41, 64, 43, 0.06)',
      grainOpacity: '0.026',
      context: 'Sunset Valley',
    },
  };

  function init() {
    const gsap = window.gsap;
    const Observer = window.Observer;
    const SplitText = window.SplitText;
    if (!gsap || !Observer) return;

    if (SplitText) {
      gsap.registerPlugin(Observer, SplitText);
    } else {
      gsap.registerPlugin(Observer);
    }

    const root = document.documentElement;
    const metaTheme = document.getElementById('meta-theme-color');
    const stage = document.getElementById('stage');
    const slides = Array.from(document.querySelectorAll('.slide'));
    const pips = Array.from(document.querySelectorAll('.pager-pip'));
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const homeBtn = document.getElementById('home-btn');
    const shareBtn = document.getElementById('share-btn');
    const contextEl = document.getElementById('topbar-context');
    const gestureHint = document.getElementById('gesture-hint');

    let currentIndex = 0;
    let activeTimeline = null;
    let themeTween = null;
    let bottleFloat = null;
    let cuePulse = null;
    let vinylSpins = [];
    let reduceMotion = false;
    let wheelCooldown = 0;
    let hasInteracted = false;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      reduceMotion = true;
      pauseAmbient();
      return () => {
        reduceMotion = false;
      };
    });

    function pauseAmbient() {
      if (bottleFloat) bottleFloat.pause();
      if (cuePulse) cuePulse.pause();
      vinylSpins.forEach((t) => t.pause());
    }

    function syncAmbient(index) {
      if (reduceMotion) {
        pauseAmbient();
        return;
      }

      // Cover wine bottle quiet equilibrium float + subtle cue line breath
      const bottle = slides[0].querySelector('.cover-bottle');
      const cueLine = slides[0].querySelector('.cue-line');
      if (index === 0) {
        if (bottle && !bottleFloat) {
          bottleFloat = gsap.to(bottle, {
            y: -7,
            rotation: 0.7,
            duration: 4.8,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          });
        } else if (bottleFloat) {
          bottleFloat.play();
        }
        if (cueLine && !cuePulse) {
          cuePulse = gsap.fromTo(
            cueLine,
            { scaleY: 0.4, opacity: 0.28 },
            { scaleY: 1, opacity: 0.65, duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true }
          );
        } else if (cuePulse) {
          cuePulse.play();
        }
      } else {
        if (bottleFloat) bottleFloat.pause();
        if (cuePulse) cuePulse.pause();
      }

      // Only the Wild Ones: continuous smooth clockwise spin on all 3 vinyls (paused off-slide!)
      if (index === 1) {
        if (vinylSpins.length === 0) {
          const discs = slides[1].querySelectorAll('.vinyl-disc');
          discs.forEach((disc, idx) => {
            const speeds = [22, 18, 24];
            vinylSpins.push(
              gsap.to(disc, {
                rotation: '+=360',
                duration: speeds[idx] || 20,
                ease: 'none',
                repeat: -1,
              })
            );
          });
        } else {
          vinylSpins.forEach((t) => t.play());
        }
      } else {
        vinylSpins.forEach((t) => t.pause());
      }
    }

    function applyTheme(index, immediate) {
      const key = slides[index].dataset.theme || 'cover';
      const tokens = THEMES[key] || THEMES.cover;
      root.dataset.theme = key;
      root.style.setProperty('--grain-opacity', tokens.grainOpacity);

      if (metaTheme) metaTheme.setAttribute('content', tokens.bg);
      if (contextEl) contextEl.textContent = tokens.context;

      if (themeTween) themeTween.kill();

      const props = {
        '--bg': tokens.bg,
        '--ink': tokens.ink,
        '--muted': tokens.muted,
        '--accent': tokens.accent,
        '--hairline': tokens.hairline,
        '--surface': tokens.surface,
      };

      if (immediate || reduceMotion) {
        gsap.set(root, props);
      } else {
        themeTween = gsap.to(root, {
          ...props,
          duration: 0.64,
          ease: 'power2.inOut',
        });
      }
    }

    function preloadAdjacent(index) {
      [index - 1, index + 1, index + 2].forEach((idx) => {
        if (idx >= 0 && idx < slides.length) {
          slides[idx].querySelectorAll('img[loading="lazy"]').forEach((img) => {
            img.loading = 'eager';
          });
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

    function buildSlideEntrance(tl, slide, index, dir) {
      const yIn = 46 * dir;

      if (index === 0) {
        const bottleWrap = slide.querySelector('.cover-bottle-wrap');
        const lines = slide.querySelectorAll('.cover-line');
        const cue = slide.querySelector('.cover-cue');

        tl.fromTo(
          bottleWrap,
          { y: 64 * dir, rotation: -3 * dir, scale: 0.94, autoAlpha: 0 },
          { y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.9, ease: 'power3.out' },
          0.12
        ).fromTo(
          lines,
          { y: 36 * dir, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.72, stagger: 0.065, ease: 'power3.out' },
          0.16
        );
        if (cue && !hasInteracted) {
          tl.fromTo(cue, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, 0.52);
        }
        return;
      }

      if (index === 1) {
        const la = slide.querySelector('.vinyl-slot--la');
        const atx = slide.querySelector('.vinyl-slot--atx');
        const nyc = slide.querySelector('.vinyl-slot--nyc');
        const booth = slide.querySelector('.wild-booth');
        const reveals = slide.querySelectorAll('[data-reveal]');

        // Iconic 3-vinyl fan-out choreography
        tl.fromTo(
          atx,
          { y: 52 * dir, scale: 0.88, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.7, ease: 'power3.out' },
          0.12
        )
          .fromTo(
            la,
            { xPercent: 48, y: 40 * dir, scale: 0.86, autoAlpha: 0 },
            { xPercent: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.78, ease: 'power3.out' },
            0.18
          )
          .fromTo(
            nyc,
            { xPercent: -48, y: 40 * dir, scale: 0.86, autoAlpha: 0 },
            { xPercent: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.78, ease: 'power3.out' },
            0.18
          )
          .fromTo(
            booth,
            { y: 36 * dir, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.65, ease: 'power3.out' },
            0.22
          )
          .fromTo(
            reveals,
            { y: 20 * dir, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.055, ease: 'power3.out' },
            0.2
          );
        return;
      }

      if (index === 5) {
        const band = slide.querySelector('.leona-band');
        const frames = slide.querySelectorAll('.leona-photo-tall, .leona-photo-wide');
        const reveals = slide.querySelectorAll('[data-reveal]');

        tl.fromTo(
          band,
          { y: 38 * dir, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.62, ease: 'power3.out' },
          0.12
        )
          .fromTo(
            frames,
            { y: 46 * dir, scale: 0.97, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, stagger: 0.09, ease: 'power3.out' },
            0.18
          )
          .fromTo(
            reveals,
            { y: 20 * dir, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out' },
            0.24
          );
        return;
      }

      // Stops 2, 3, 4: layered parallax photo frames + clean editorial typography
      const frames = slide.querySelectorAll('[data-parallax]');
      const reveals = slide.querySelectorAll('[data-reveal]');

      frames.forEach((frame, i) => {
        const mult = Number(frame.dataset.parallax) || 1.2;
        tl.fromTo(
          frame,
          { y: yIn * mult, scale: 0.975, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: 'power3.out' },
          0.12 + i * 0.07
        );
      });

      tl.fromTo(
        reveals,
        { y: 20 * dir, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.54, stagger: 0.055, ease: 'power3.out' },
        0.2
      );
    }

    function goTo(targetIndex, { immediate = false } = {}) {
      const clamped = Math.max(0, Math.min(slides.length - 1, targetIndex));
      if (clamped === currentIndex && !immediate) return;

      if (!hasInteracted && clamped !== 0) {
        hasInteracted = true;
        if (gestureHint) {
          gsap.to(gestureHint, { autoAlpha: 0, duration: reduceMotion ? 0 : 0.2 });
        }
      }

      const outgoingIndex = currentIndex;
      const dir = clamped >= outgoingIndex ? 1 : -1;
      const outgoing = slides[outgoingIndex];
      const incoming = slides[clamped];

      if (activeTimeline) {
        activeTimeline.kill();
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

      const outInner = outgoing.querySelector('[data-drag-layer]');
      const inInner = incoming.querySelector('[data-drag-layer]');
      if (inInner) gsap.set(inInner, { y: 0 });

      if (immediate || reduceMotion) {
        if (outgoing !== incoming) {
          outgoing.classList.remove('is-active');
          outgoing.hidden = true;
          gsap.set(outgoing, { autoAlpha: 0 });
          if (outInner) gsap.set(outInner, { clearProps: 'transform' });
        }
        gsap.set(incoming, { autoAlpha: 1 });
        syncAmbient(clamped);
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          if (outgoing !== incoming) {
            outgoing.classList.remove('is-active');
            outgoing.hidden = true;
            if (outInner) gsap.set(outInner, { clearProps: 'transform,opacity' });
            gsap.set(outgoing.querySelectorAll('[data-parallax], [data-reveal], .vinyl-slot, .cover-line, .leona-band'), {
              clearProps: 'transform,opacity,visibility',
            });
          }
          syncAmbient(clamped);
        },
      });

      activeTimeline = tl;

      // Outgoing lifts cleanly along the vertical swipe axis
      if (outgoing !== incoming && outInner) {
        const outParallax = outgoing.querySelectorAll('[data-parallax]');
        tl.to(
          outInner,
          {
            y: -48 * dir,
            autoAlpha: 0,
            duration: 0.38,
            ease: 'power2.inOut',
          },
          0
        )
          .to(
            outParallax,
            {
              y: -26 * dir,
              duration: 0.36,
              ease: 'power2.in',
            },
            0
          )
          .set(outgoing, { autoAlpha: 0 }, 0.38);
      }

      // Incoming rises into place with its bespoke venue choreography
      tl.set(incoming, { autoAlpha: 1 }, 0.08);
      if (inInner) tl.set(inInner, { autoAlpha: 1, y: 0 }, 0.08);
      buildSlideEntrance(tl, incoming, clamped, dir);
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
    if (homeBtn) homeBtn.addEventListener('click', () => goTo(0));

    pips.forEach((pip) => {
      pip.addEventListener('click', () => {
        const idx = Number(pip.dataset.go);
        if (!Number.isNaN(idx)) goTo(idx);
      });
    });

    // Native share / clipboard copy
    if (shareBtn) {
      let resetTimer = null;
      shareBtn.addEventListener('click', async () => {
        const shareUrl = window.location.origin + window.location.pathname;
        const shareData = {
          title: 'things to do in Austin',
          text: 'Dec 29 – Jan 2 · Five Austin spots, in order.',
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

    // Keyboard navigation (vertical + home/end)
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        if (document.activeElement && document.activeElement.closest('a, button')) return;
        e.preventDefault();
        if (currentIndex < slides.length - 1) goTo(currentIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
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

    // Vertical swipe (touch & pointer) with live tactile drag-follow + clean tap-to-advance
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDeltaY = 0;
    let isVerticalDrag = false;
    let didDrag = false;
    let innerYTo = null;

    function attachDragQuickTo() {
      const inner = slides[currentIndex].querySelector('[data-drag-layer]');
      if (!inner || reduceMotion) {
        innerYTo = null;
        return;
      }
      innerYTo = gsap.quickTo(inner, 'y', { duration: 0.14, ease: 'power2.out' });
    }

    Observer.create({
      target: stage,
      type: 'touch,pointer',
      dragMinimum: 6,
      onPress: (self) => {
        if (self.event.target && self.event.target.closest('a, button')) return;
        dragStartX = self.x;
        dragStartY = self.y;
        dragDeltaY = 0;
        isVerticalDrag = false;
        didDrag = false;
        attachDragQuickTo();
      },
      onDrag: (self) => {
        if (self.event.target && self.event.target.closest('a, button')) return;
        const dx = self.x - dragStartX;
        const dy = self.y - dragStartY;

        if (!isVerticalDrag && Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
          isVerticalDrag = true;
          didDrag = true;
        }

        if (isVerticalDrag) {
          dragDeltaY = dy;
          // Natural scroll feel: dragging finger UP scrolls down to next page; dragging DOWN pulls previous page
          const atEdge = (currentIndex === 0 && dy > 0) || (currentIndex === slides.length - 1 && dy < 0);
          const factor = atEdge ? 0.08 : 0.26;
          const clampedY = Math.max(-56, Math.min(56, dy * factor));
          if (innerYTo) innerYTo(clampedY);
        }
      },
      onRelease: () => {
        if (!isVerticalDrag) return;
        const inner = slides[currentIndex].querySelector('[data-drag-layer]');
        const threshold = 42;

        if (dragDeltaY < -threshold && currentIndex < slides.length - 1) {
          goTo(currentIndex + 1);
        } else if (dragDeltaY > threshold && currentIndex > 0) {
          goTo(currentIndex - 1);
        } else if (inner && !reduceMotion) {
          gsap.to(inner, { y: 0, duration: 0.36, ease: 'power3.out' });
        }

        isVerticalDrag = false;
        setTimeout(() => {
          didDrag = false;
        }, 70);
      },
    });

    // Vertical scroll wheel / trackpad swipe on desktop
    Observer.create({
      target: stage,
      type: 'wheel',
      tolerance: 18,
      onChangeY: (self) => {
        const now = Date.now();
        if (now - wheelCooldown < 580) return;
        if (Math.abs(self.deltaY) > 18) {
          wheelCooldown = now;
          if (self.deltaY > 0 && currentIndex < slides.length - 1) {
            goTo(currentIndex + 1);
          } else if (self.deltaY < 0 && currentIndex > 0) {
            goTo(currentIndex - 1);
          }
        }
      },
    });

    // Tap anywhere on the stage (except links/buttons) runs the full animated transition once
    stage.addEventListener('click', (e) => {
      if (didDrag) return;
      if (e.target && e.target.closest('a, button')) return;
      next();
    });

    // Hash deep-linking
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

    // Initial arrival (with GSAP SplitText mask reveal on the Cover, inspired by Yevgeniya Grab!)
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
    if (reduceMotion) {
      gsap.set(firstSlide, { autoAlpha: 1 });
      syncAmbient(initialIndex);
    } else if (initialIndex === 0) {
      const bottleWrap = firstSlide.querySelector('.cover-bottle-wrap');
      const titleLines = firstSlide.querySelectorAll('[data-split-line]');
      const cue = firstSlide.querySelector('.cover-cue');

      const runCoverIntro = () => {
        const intro = gsap.timeline({
          onComplete: () => syncAmbient(0),
        });
        intro.set(firstSlide, { autoAlpha: 1 });

        if (SplitText) {
          const splits = Array.from(titleLines).map((el) =>
            SplitText.create(el, { type: 'lines', mask: 'lines' })
          );
          const maskedLines = splits.flatMap((sp) => sp.lines);
          intro
            .fromTo(
              bottleWrap,
              { y: 68, rotation: -3.5, scale: 0.94, autoAlpha: 0 },
              { y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 1.08, ease: 'power3.out' },
              0.05
            )
            .from(
              maskedLines,
              {
                yPercent: 115,
                duration: 0.9,
                stagger: 0.085,
                ease: 'power3.out',
              },
              0.14
            );
        } else {
          intro
            .fromTo(
              bottleWrap,
              { y: 68, rotation: -3.5, scale: 0.94, autoAlpha: 0 },
              { y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 1.05, ease: 'power3.out' },
              0.05
            )
            .fromTo(
              titleLines,
              { y: 30, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, ease: 'power3.out' },
              0.14
            );
        }

        if (cue) {
          intro.fromTo(cue, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55 }, 0.65);
        }
      };

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(runCoverIntro);
      } else {
        runCoverIntro();
      }
    } else {
      const intro = gsap.timeline({ onComplete: () => syncAmbient(initialIndex) });
      intro.set(firstSlide, { autoAlpha: 1 });
      buildSlideEntrance(intro, firstSlide, initialIndex, 1);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
