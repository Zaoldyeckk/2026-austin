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
    const DrawSVGPlugin = window.DrawSVGPlugin;
    if (!gsap || !Observer) return;

    const plugins = [Observer];
    if (SplitText) plugins.push(SplitText);
    if (DrawSVGPlugin) plugins.push(DrawSVGPlugin);
    gsap.registerPlugin(...plugins);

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
    let reduceMotion = false;
    let wheelCooldown = 0;
    let hasInteracted = false;

    // Ambient loops keyed by slide index so off-screen slides consume zero CPU
    const ambientMap = new Map();

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      reduceMotion = true;
      pauseAllAmbient();
      return () => {
        reduceMotion = false;
      };
    });

    function pauseAllAmbient() {
      ambientMap.forEach((tweens) => tweens.forEach((t) => t.pause()));
    }

    function ensureAmbient(index) {
      if (ambientMap.has(index)) return ambientMap.get(index);
      const list = [];
      const slide = slides[index];

      if (index === 0) {
        // Cover comic martini glass subtle clink sway + liquid counter-tilt + olive bob + cue breath
        const glass = slide.querySelector('.martini-glass');
        const liquid = slide.querySelector('.martini-liquid');
        const pick = slide.querySelector('.martini-pick');
        const sparks = slide.querySelectorAll('.martini-spark');
        const bubbles = slide.querySelectorAll('.martini-bubble');
        const cueLine = slide.querySelector('.cue-line');

        if (glass) {
          list.push(
            gsap.to(glass, {
              rotation: 2.2,
              y: -5,
              svgOrigin: '160 322',
              duration: 3.4,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (liquid) {
          list.push(
            gsap.to(liquid, {
              rotation: -2.6,
              svgOrigin: '160 155',
              duration: 3.4,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (pick) {
          list.push(
            gsap.to(pick, {
              y: -3.5,
              rotation: -1.8,
              svgOrigin: '168 130',
              duration: 2.8,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (sparks.length) {
          list.push(
            gsap.to(sparks, {
              opacity: 0.35,
              scale: 0.85,
              transformOrigin: 'center',
              duration: 1.9,
              stagger: 0.25,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (bubbles.length) {
          list.push(
            gsap.to(bubbles, {
              y: -14,
              opacity: 0,
              duration: 2.4,
              stagger: 0.6,
              ease: 'sine.out',
              repeat: -1,
            })
          );
        }
        if (cueLine) {
          list.push(
            gsap.fromTo(
              cueLine,
              { scaleY: 0.4, opacity: 0.28 },
              { scaleY: 1, opacity: 0.65, duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true }
            )
          );
        }
      } else if (index === 1) {
        // Only the Wild Ones: 3 continuous clockwise rotating vinyls
        const discs = slide.querySelectorAll('.vinyl-disc');
        const speeds = [22, 18, 24];
        discs.forEach((disc, i) => {
          list.push(
            gsap.to(disc, {
              rotation: '+=360',
              duration: speeds[i] || 20,
              ease: 'none',
              repeat: -1,
            })
          );
        });
      } else if (index === 2) {
        // Hotel San José comic garden: waving oak tree, waving bamboo grove, agave sway, warm glowing bulbs, drifting breeze leaves
        const leftTree = slide.querySelector('.tree-sway-left');
        const rightTree = slide.querySelector('.tree-sway-right');
        const agave = slide.querySelector('.tree-sway-mid');
        const lights = slide.querySelector('.garden-lights');
        const bulbs = slide.querySelectorAll('.garden-bulb');
        const leaves = slide.querySelectorAll('.garden-leaf');

        if (leftTree) {
          list.push(
            gsap.to(leftTree, {
              rotation: 3.2,
              skewX: 1.6,
              svgOrigin: '58 306',
              duration: 3.6,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (rightTree) {
          list.push(
            gsap.to(rightTree, {
              rotation: -3.5,
              skewX: -1.8,
              svgOrigin: '378 304',
              duration: 4.1,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (agave) {
          list.push(
            gsap.to(agave, {
              rotation: 2.2,
              svgOrigin: '88 296',
              duration: 3.1,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (lights) {
          list.push(
            gsap.to(lights, {
              y: 2.5,
              duration: 3.4,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (bulbs.length) {
          list.push(
            gsap.to(bulbs, {
              opacity: 0.62,
              duration: 2.2,
              stagger: { each: 0.28, from: 'random' },
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        leaves.forEach((leaf, i) => {
          list.push(
            gsap.fromTo(
              leaf,
              { x: -16, y: -8, rotation: -15, opacity: 0 },
              {
                x: 44 + i * 18,
                y: 64 + i * 12,
                rotation: 38,
                opacity: 0.9,
                duration: 5.2 + i * 1.4,
                delay: i * 1.8,
                ease: 'sine.inOut',
                repeat: -1,
              }
            )
          );
        });
      } else if (index === 3) {
        // Still Austin comic copper distiller continuously giving out smoke puffs + gauge tick
        const smokes = slide.querySelectorAll('.still-smoke');
        const curl = slide.querySelector('.still-smoke-curl');
        const needle = slide.querySelector('.distiller-needle');

        smokes.forEach((puff, i) => {
          list.push(
            gsap.fromTo(
              puff,
              { y: 20, x: -4, scale: 0.52, opacity: 0, transformOrigin: 'center' },
              {
                y: -36 - i * 8,
                x: 10 + (i % 2 === 0 ? 8 : -6),
                scale: 1.18,
                opacity: 0,
                keyframes: [
                  { opacity: 0.88, duration: 1.1, ease: 'power1.out' },
                  { opacity: 0, duration: 2.3, ease: 'power1.in' },
                ],
                duration: 3.4 + i * 0.45,
                delay: i * 0.72,
                repeat: -1,
                ease: 'sine.out',
              }
            )
          );
        });
        if (curl) {
          list.push(
            gsap.fromTo(
              curl,
              { y: 10, opacity: 0 },
              {
                y: -26,
                keyframes: [
                  { opacity: 0.75, duration: 0.9 },
                  { opacity: 0, duration: 1.6 },
                ],
                duration: 2.5,
                repeat: -1,
                ease: 'sine.out',
              }
            )
          );
        }
        if (needle) {
          list.push(
            gsap.to(needle, {
              rotation: 34,
              svgOrigin: '76 202',
              duration: 2.6,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
      } else if (index === 4) {
        // Bathe comic sauna heat ribbons + cold plunge droplet & ripple + eucalyptus sway
        const steams = slide.querySelectorAll('.bathe-steam');
        const ripples = slide.querySelectorAll('.bathe-ripple');
        const drop = slide.querySelector('.bathe-drop');
        const sprig = slide.querySelector('.bathe-sprig');

        steams.forEach((steam, i) => {
          list.push(
            gsap.fromTo(
              steam,
              { y: 10, opacity: 0.25 },
              {
                y: -14,
                opacity: 0.92,
                duration: 2.6 + i * 0.4,
                delay: i * 0.35,
                ease: 'sine.inOut',
                repeat: -1,
                yoyo: true,
              }
            )
          );
        });
        if (ripples.length) {
          list.push(
            gsap.fromTo(
              ripples,
              { scale: 0.82, opacity: 0.8, transformOrigin: 'center' },
              {
                scale: 1.12,
                opacity: 0.15,
                duration: 2.8,
                stagger: 0.6,
                ease: 'sine.out',
                repeat: -1,
              }
            )
          );
        }
        if (drop) {
          list.push(
            gsap.fromTo(
              drop,
              { y: -6, opacity: 0 },
              {
                y: 16,
                keyframes: [
                  { opacity: 0.95, duration: 0.6 },
                  { opacity: 0, duration: 1.4 },
                ],
                duration: 2.8,
                ease: 'power1.in',
                repeat: -1,
              }
            )
          );
        }
        if (sprig) {
          list.push(
            gsap.to(sprig, {
              rotation: -4,
              svgOrigin: '40 242',
              duration: 3.6,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
      }

      ambientMap.set(index, list);
      return list;
    }

    function syncAmbient(index) {
      pauseAllAmbient();
      if (reduceMotion) return;
      const list = ensureAmbient(index);
      list.forEach((t) => t.play());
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
        const martini = slide.querySelector('.martini-stage');
        const lines = slide.querySelectorAll('.cover-line');
        const cue = slide.querySelector('.cover-cue');

        tl.fromTo(
          lines,
          { y: 32 * dir, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.72, stagger: 0.08, ease: 'power3.out' },
          0.12
        ).fromTo(
          martini,
          { y: 58 * dir, rotation: -5 * dir, scale: 0.92, autoAlpha: 0 },
          { y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.88, ease: 'power3.out' },
          0.16
        );
        if (cue && !hasInteracted) {
          tl.fromTo(cue, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, 0.5);
        }
        return;
      }

      if (index === 1) {
        const la = slide.querySelector('.vinyl-slot--la');
        const atx = slide.querySelector('.vinyl-slot--atx');
        const nyc = slide.querySelector('.vinyl-slot--nyc');
        const reveals = slide.querySelectorAll('[data-reveal]');

        tl.fromTo(
          atx,
          { y: 54 * dir, scale: 0.88, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: 'power3.out' },
          0.12
        )
          .fromTo(
            la,
            { xPercent: 52, y: 40 * dir, scale: 0.86, autoAlpha: 0 },
            { xPercent: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.8, ease: 'power3.out' },
            0.18
          )
          .fromTo(
            nyc,
            { xPercent: -52, y: 40 * dir, scale: 0.86, autoAlpha: 0 },
            { xPercent: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.8, ease: 'power3.out' },
            0.18
          )
          .fromTo(
            reveals,
            { y: 20 * dir, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out' },
            0.22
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

      // Stops 2 (comic garden), 3 (Still Austin photos + distiller), 4 (Bathe photo + comic steam)
      const frames = slide.querySelectorAll('[data-parallax]');
      const reveals = slide.querySelectorAll('[data-reveal]');
      const distiller = slide.querySelector('.distiller-art');

      frames.forEach((frame, i) => {
        const mult = Number(frame.dataset.parallax) || 1.25;
        tl.fromTo(
          frame,
          { y: yIn * mult, scale: 0.975, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.74, ease: 'power3.out' },
          0.12 + i * 0.08
        );
      });

      if (distiller) {
        tl.fromTo(
          distiller,
          { y: 34 * dir, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.76, ease: 'power3.out' },
          0.2
        );
      }

      if (index === 4 && DrawSVGPlugin) {
        const steamPaths = slide.querySelectorAll('.bathe-steam');
        tl.fromTo(
          steamPaths,
          { drawSVG: '0% 0%' },
          { drawSVG: '0% 100%', duration: 0.9, stagger: 0.1, ease: 'power2.out' },
          0.25
        );
      }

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
            gsap.set(
              outgoing.querySelectorAll('[data-parallax], [data-reveal], .vinyl-slot, .cover-line, .leona-band, .distiller-art'),
              { clearProps: 'transform,opacity,visibility' }
            );
          }
          syncAmbient(clamped);
        },
      });

      activeTimeline = tl;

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

    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    if (homeBtn) homeBtn.addEventListener('click', () => goTo(0));

    pips.forEach((pip) => {
      pip.addEventListener('click', () => {
        const idx = Number(pip.dataset.go);
        if (!Number.isNaN(idx)) goTo(idx);
      });
    });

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

    // Vertical swipe (touch & pointer) with live drag follow + tap-through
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

    // Initial arrival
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
      const martini = firstSlide.querySelector('.martini-stage');
      const pick = firstSlide.querySelector('.martini-pick');
      const sparks = firstSlide.querySelectorAll('.martini-spark');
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
          intro.from(
            maskedLines,
            { yPercent: 115, duration: 0.85, stagger: 0.1, ease: 'power3.out' },
            0.08
          );
        } else {
          intro.fromTo(
            titleLines,
            { y: 26, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.75, stagger: 0.1, ease: 'power3.out' },
            0.08
          );
        }

        intro
          .fromTo(
            martini,
            { y: 54, rotation: -6, scale: 0.92, autoAlpha: 0 },
            { y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.95, ease: 'power3.out' },
            0.14
          )
          .fromTo(
            pick,
            { y: -24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.65, ease: 'power2.out' },
            0.38
          );

        if (DrawSVGPlugin && sparks.length) {
          intro.fromTo(
            sparks,
            { drawSVG: '0% 0%' },
            { drawSVG: '0% 100%', duration: 0.45, stagger: 0.06, ease: 'power2.out' },
            0.52
          );
        }

        if (cue) {
          intro.fromTo(cue, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, 0.65);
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
