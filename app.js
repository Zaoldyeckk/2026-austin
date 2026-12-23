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

    // Real-time atmospheric canvas controller for Page 4 (Bathe: sauna steam + cold-plunge water ripples)
    function createBatheAtmosphere(canvas, poolEl) {
      if (!canvas) return null;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Dedicated offscreen buffer for water ripples so the basalt stones cleanly occlude ripples
      const waterBuf = document.createElement('canvas');
      const wctx = waterBuf.getContext('2d');

      let width = 0;
      let height = 0;
      let dpr = 1;
      let running = false;
      let time = 0;
      let nextDropIn = 0.7;
      let lastPointerRipple = 0;

      // Offscreen soft volumetric mist sprite (layered organic cloud lobes, zero flat strokes)
      const mistSprite = document.createElement('canvas');
      mistSprite.width = 180;
      mistSprite.height = 180;
      const mctx = mistSprite.getContext('2d');
      const lobes = [
        [90, 90, 68, 0.36],
        [62, 78, 48, 0.30],
        [118, 84, 50, 0.28],
        [84, 58, 44, 0.24],
        [100, 114, 48, 0.26],
        [74, 108, 40, 0.22],
      ];
      lobes.forEach(([lx, ly, lr, la]) => {
        const g = mctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
        g.addColorStop(0, `rgba(248, 243, 236, ${la})`);
        g.addColorStop(0.42, `rgba(226, 219, 210, ${la * 0.48})`);
        g.addColorStop(1, 'rgba(218, 212, 204, 0)');
        mctx.fillStyle = g;
        mctx.beginPath();
        mctx.arc(lx, ly, lr, 0, Math.PI * 2);
        mctx.fill();
      });

      // Second narrower curly vapor wisp sprite for realistic rising sauna tendrils
      const wispSprite = document.createElement('canvas');
      wispSprite.width = 160;
      wispSprite.height = 200;
      const wsctx = wispSprite.getContext('2d');
      const wispLobes = [
        [80, 145, 36, 0.28],
        [72, 108, 32, 0.26],
        [88, 72, 28, 0.22],
        [78, 42, 24, 0.16],
      ];
      wispLobes.forEach(([lx, ly, lr, la]) => {
        const g = wsctx.createRadialGradient(lx, ly, 1, lx, ly, lr);
        g.addColorStop(0, `rgba(246, 240, 230, ${la})`);
        g.addColorStop(0.5, `rgba(216, 208, 198, ${la * 0.42})`);
        g.addColorStop(1, 'rgba(216, 208, 198, 0)');
        wsctx.fillStyle = g;
        wsctx.beginPath();
        wsctx.arc(lx, ly, lr, 0, Math.PI * 2);
        wsctx.fill();
      });

      const ripples = [];
      const steamPlumes = [];

      // Canvas inset is -16% top, -12% left/right, -8% bottom => pool occupies:
      // x in [0.0968 .. 0.9032] (scale 0.8065), y in [0.1290 .. 0.9355] (scale 0.8065)
      const POOL_X0 = 0.0968;
      const POOL_Y0 = 0.1290;
      const POOL_S = 0.8065;

      // Exact analytic silhouette of the 5 wet volcanic basalt stones in pool coordinates (0..1)
      const stoneSilhouettes = [
        { cx: 0.500, cy: 0.338, rx: 0.156, ry: 0.106, rot: 0 },
        { cx: 0.495, cy: 0.478, rx: 0.212, ry: 0.116, rot: 0 },
        { cx: 0.258, cy: 0.506, rx: 0.136, ry: 0.118, rot: -0.36 },
        { cx: 0.678, cy: 0.412, rx: 0.128, ry: 0.088, rot: 0.22 },
        { cx: 0.422, cy: 0.690, rx: 0.174, ry: 0.132, rot: 0.10 },
        { cx: 0.708, cy: 0.602, rx: 0.158, ry: 0.116, rot: 0.20 },
      ];

      function spawnSteam(prewarmed, isWisp) {
        const life = isWisp ? 5.0 + Math.random() * 3.2 : 6.4 + Math.random() * 4.2;
        const age = prewarmed ? Math.random() * life : 0;
        return {
          isWisp,
          x: 0.40 + Math.random() * 0.20,
          y: isWisp ? 0.48 + Math.random() * 0.10 : 0.46 + Math.random() * 0.12,
          vx: (Math.random() - 0.5) * 0.011,
          vy: isWisp ? -(0.048 + Math.random() * 0.026) : -(0.036 + Math.random() * 0.022),
          driftAmp: 0.018 + Math.random() * 0.024,
          driftFreq: 0.6 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          rot: (Math.random() - 0.5) * (isWisp ? 0.55 : Math.PI * 2),
          vrot: (Math.random() - 0.5) * (isWisp ? 0.08 : 0.16),
          baseSize: isWisp ? 0.15 + Math.random() * 0.09 : 0.17 + Math.random() * 0.11,
          peakAlpha: isWisp ? 0.15 + Math.random() * 0.08 : 0.12 + Math.random() * 0.065,
          age,
          life,
        };
      }

      // 24 volumetric sauna vapor plumes (14 soft wide clouds + 10 rising wispy tendrils)
      for (let i = 0; i < 14; i += 1) steamPlumes.push(spawnSteam(true, false));
      for (let i = 0; i < 10; i += 1) steamPlumes.push(spawnSteam(true, true));

      // Natural plunge-pool ripple origins in the open obsidian water surrounding the stones
      const dropZones = [
        { x: 0.50, y: 0.63, startR: 0.26, maxR: 0.46, encircling: true },
        { x: 0.19, y: 0.69, startR: 0.014, maxR: 0.21, encircling: false },
        { x: 0.82, y: 0.67, startR: 0.014, maxR: 0.20, encircling: false },
        { x: 0.54, y: 0.84, startR: 0.014, maxR: 0.24, encircling: false },
        { x: 0.28, y: 0.80, startR: 0.014, maxR: 0.22, encircling: false },
        { x: 0.74, y: 0.78, startR: 0.014, maxR: 0.21, encircling: false },
      ];

      function spawnRipple(customX, customY, preAge = 0, forceEncircling = false) {
        const zone = forceEncircling
          ? dropZones[0]
          : dropZones[Math.floor(Math.random() * dropZones.length)];
        const x = customX !== undefined ? customX : zone.x + (Math.random() - 0.5) * 0.04;
        const y = customY !== undefined ? customY : zone.y + (Math.random() - 0.5) * 0.025;
        const isEncircling = forceEncircling || (customX === undefined && zone.encircling);
        ripples.push({
          x,
          y,
          age: preAge,
          life: isEncircling ? 5.6 : 3.8 + Math.random() * 1.1,
          startR: isEncircling ? 0.25 : 0.014,
          maxR: isEncircling ? 0.46 : zone.maxR,
          strength: isEncircling ? 0.78 : 0.82 + Math.random() * 0.18,
          warmTint: isEncircling ? 0.55 : 0.28,
        });
        if (ripples.length > 9) ripples.shift();
      }

      // Pre-warm calm overlapping cold-plunge ripples for instant poise on frame 1
      spawnRipple(0.50, 0.63, 1.3, true);
      spawnRipple(0.50, 0.63, 3.6, true);
      spawnRipple(0.20, 0.70, 0.9, false);
      spawnRipple(0.79, 0.69, 2.0, false);

      function resize() {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        const pw = Math.round(width * dpr);
        const ph = Math.round(height * dpr);
        canvas.width = pw;
        canvas.height = ph;
        waterBuf.width = pw;
        waterBuf.height = ph;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function drawFrame(dt) {
        if (width < 10 || height < 10) {
          resize();
          if (width < 10 || height < 10) return;
        }

        time += dt;
        ctx.clearRect(0, 0, width, height);
        wctx.clearRect(0, 0, width, height);

        const aspectY = 0.36; // Exact 3/4 overhead water perspective matching the basalt stones

        // 1. Render cold-plunge concentric water ripples onto offscreen waterBuf
        nextDropIn -= dt;
        if (dt > 0 && nextDropIn <= 0) {
          spawnRipple();
          nextDropIn = 1.55 + Math.random() * 1.35;
        }

        wctx.save();
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const rp = ripples[i];
          rp.age += dt;
          if (rp.age >= rp.life) {
            ripples.splice(i, 1);
            continue;
          }
          const p = rp.age / rp.life;
          const eased = 1 - Math.pow(1 - p, 2.25);
          const radiusX = (rp.startR + (rp.maxR - rp.startR) * eased) * width;
          const radiusY = radiusX * aspectY;
          const fade = Math.sin(Math.min(1, p * 3.8) * (Math.PI / 2)) * Math.pow(1 - p, 1.5) * rp.strength;
          const cx = rp.x * width;
          const cy = rp.y * height;

          // Droplet meniscus splash glint on touchdown
          if (p < 0.14 && rp.startR < 0.05) {
            const gAlpha = (1 - p / 0.14) * 0.42;
            const gRad = Math.max(4, radiusX * 0.55);
            const dropG = wctx.createRadialGradient(cx, cy, 0, cx, cy, gRad);
            dropG.addColorStop(0, `rgba(214, 232, 238, ${gAlpha})`);
            dropG.addColorStop(1, 'rgba(170, 200, 210, 0)');
            wctx.fillStyle = dropG;
            wctx.beginPath();
            wctx.ellipse(cx, cy, gRad, gRad * aspectY, 0, 0, Math.PI * 2);
            wctx.fill();
          }

          // Soft liquid specular wave crests + velvet dark troughs (no harsh wireframe strokes)
          const harmonics = [
            { mult: 1.0, alpha: 1.0, glowW: 7.5, crestW: 1.45 },
            { mult: 0.80, alpha: 0.55, glowW: 5.0, crestW: 1.0 },
            { mult: 0.62, alpha: 0.25, glowW: 3.5, crestW: 0.7 },
          ];
          harmonics.forEach((h) => {
            const rx = radiusX * h.mult;
            const ry = radiusY * h.mult;
            if (rx < 4) return;
            const a = fade * h.alpha;

            // Broad liquid light reflection sheen along the wave slope
            const glowGrad = wctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
            glowGrad.addColorStop(0, `rgba(160, 186, 198, ${a * 0.04})`);
            glowGrad.addColorStop(0.28, `rgba(190, 212, 222, ${a * 0.18})`);
            glowGrad.addColorStop(0.55, `rgba(216, 174, 114, ${a * (0.12 + rp.warmTint * 0.12)})`);
            glowGrad.addColorStop(0.82, `rgba(182, 204, 214, ${a * 0.15})`);
            glowGrad.addColorStop(1, `rgba(150, 174, 186, ${a * 0.03})`);
            wctx.strokeStyle = glowGrad;
            wctx.lineWidth = h.glowW;
            wctx.beginPath();
            wctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            wctx.stroke();

            // Delicate dark water trough inside the crest for physical depth
            wctx.strokeStyle = `rgba(5, 5, 5, ${a * 0.45})`;
            wctx.lineWidth = h.crestW * 2.1;
            wctx.beginPath();
            wctx.ellipse(cx, cy + 1.4, rx * 0.985, ry * 0.985, 0, 0, Math.PI * 2);
            wctx.stroke();

            // Fine cool-ice & warm-brass glancing specular crest highlight
            const crestGrad = wctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
            crestGrad.addColorStop(0, `rgba(184, 206, 216, ${a * 0.08})`);
            crestGrad.addColorStop(0.30, `rgba(214, 228, 234, ${a * 0.42})`);
            crestGrad.addColorStop(0.58, `rgba(222, 184, 128, ${a * (0.24 + rp.warmTint * 0.25)})`);
            crestGrad.addColorStop(0.85, `rgba(190, 212, 220, ${a * 0.34})`);
            crestGrad.addColorStop(1, `rgba(165, 188, 198, ${a * 0.06})`);
            wctx.strokeStyle = crestGrad;
            wctx.lineWidth = h.crestW;
            wctx.beginPath();
            wctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            wctx.stroke();
          });
        }

        // Occlude water ripples behind all 5 solid volcanic stones so ripples wrap cleanly around each waterline!
        wctx.globalCompositeOperation = 'destination-out';
        wctx.filter = 'blur(3.5px)';
        wctx.fillStyle = '#000';
        stoneSilhouettes.forEach((st) => {
          const sx = (POOL_X0 + st.cx * POOL_S) * width;
          const sy = (POOL_Y0 + st.cy * POOL_S) * height;
          const srx = st.rx * POOL_S * width;
          const sry = st.ry * POOL_S * height;
          wctx.beginPath();
          wctx.ellipse(sx, sy, srx, sry, st.rot, 0, Math.PI * 2);
          wctx.fill();
        });
        wctx.filter = 'none';
        wctx.restore();

        // Composite stone-occluded cold-plunge water ripples onto main canvas
        ctx.drawImage(waterBuf, 0, 0, width, height);

        // 2. Subtle warm sauna thermal ember breath tucked deep in the lower basalt crevice
        const breath = 0.5 + 0.5 * Math.sin(time * ((Math.PI * 2) / 5.4));
        const emberX = (POOL_X0 + 0.515 * POOL_S) * width;
        const emberY = (POOL_Y0 + 0.595 * POOL_S) * height;
        const emberR = width * (0.145 + breath * 0.028);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const emberGrad = ctx.createRadialGradient(emberX, emberY, 2, emberX, emberY, emberR);
        emberGrad.addColorStop(0, `rgba(220, 152, 66, ${0.18 + breath * 0.09})`);
        emberGrad.addColorStop(0.45, `rgba(198, 134, 62, ${0.07 + breath * 0.04})`);
        emberGrad.addColorStop(1, 'rgba(198, 134, 62, 0)');
        ctx.fillStyle = emberGrad;
        ctx.beginPath();
        ctx.arc(emberX, emberY, emberR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 3. Rising volumetric sauna steam curling smoothly up from the heated basalt stones
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < steamPlumes.length; i += 1) {
          const s = steamPlumes[i];
          s.age += dt;
          if (s.age >= s.life) {
            steamPlumes[i] = spawnSteam(false, s.isWisp);
            continue;
          }
          const p = s.age / s.life;
          const riseY = s.y + s.vy * s.age;
          const curlX =
            s.x +
            s.vx * s.age +
            Math.sin(s.age * s.driftFreq + s.phase) * s.driftAmp * (0.35 + p * 1.15);
          const scale = s.isWisp ? 0.5 + p * 0.95 : 0.45 + p * 1.25;
          const drawW = s.baseSize * width * scale;
          const drawH = s.isWisp ? drawW * 1.32 : drawW;
          const fadeIn = Math.min(1, p / 0.20);
          const fadeOut = Math.pow(1 - p, 1.3);
          const alpha = s.peakAlpha * fadeIn * fadeOut;

          if (alpha > 0.004) {
            ctx.save();
            ctx.translate(curlX * width, riseY * height);
            ctx.rotate(s.rot + s.vrot * s.age);
            ctx.globalAlpha = alpha;
            ctx.drawImage(
              s.isWisp ? wispSprite : mistSprite,
              -drawW / 2,
              -drawH / 2,
              drawW,
              drawH
            );
            ctx.restore();
          }
        }
        ctx.restore();
      }

      const onTick = (_t, deltaMs) => {
        if (!running) return;
        const dt = Math.min(deltaMs / 1000, 0.05);
        drawFrame(dt);
      };

      // Subtle interactive cold-plunge ripple on pointer glide over the pool (without blocking swipe/tap)
      if (poolEl) {
        poolEl.addEventListener(
          'pointermove',
          (e) => {
            if (!running || reduceMotion) return;
            const now = performance.now();
            if (now - lastPointerRipple < 280) return;
            const rect = canvas.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = (e.clientY - rect.top) / rect.height;
            if (ny > 0.56 && ny < 0.88 && nx > 0.14 && nx < 0.86) {
              lastPointerRipple = now;
              spawnRipple(nx, ny, 0, false);
            }
          },
          { passive: true }
        );
      }

      window.addEventListener('resize', () => {
        if (running) resize();
      });

      return {
        start() {
          resize();
          if (running) return;
          running = true;
          drawFrame(0);
          gsap.ticker.add(onTick);
        },
        stop() {
          if (!running) return;
          running = false;
          gsap.ticker.remove(onTick);
        },
        renderStatic() {
          resize();
          drawFrame(0);
        },
      };
    }

    const batheFx = createBatheAtmosphere(
      document.getElementById('bathe-canvas'),
      document.querySelector('.bathe-pool')
    );

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      reduceMotion = true;
      pauseAllAmbient();
      if (batheFx && currentIndex === 4) batheFx.renderStatic();
      return () => {
        reduceMotion = false;
      };
    });

    function pauseAllAmbient() {
      ambientMap.forEach((tweens) => tweens.forEach((t) => t.pause()));
      if (batheFx) batheFx.stop();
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
        // Hotel San José borderless textured garden: organic waving oak & bamboo canopies + subtle candle breath + drifting leaves
        const leftTree = slide.querySelector('.garden-canopy--left');
        const rightTree = slide.querySelector('.garden-canopy--right');
        const candle = slide.querySelector('.candle-glow');
        const leaves = slide.querySelectorAll('.breeze-leaf');

        if (leftTree) {
          list.push(
            gsap.to(leftTree, {
              rotation: 2.3,
              skewX: 1.2,
              duration: 4.4,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (rightTree) {
          list.push(
            gsap.to(rightTree, {
              rotation: -2.7,
              skewX: -1.5,
              duration: 5.1,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
            })
          );
        }
        if (candle) {
          list.push(
            gsap.to(candle, {
              scale: 1.28,
              opacity: 0.55,
              duration: 1.7,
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
              { x: -12, y: -10, rotation: -24, opacity: 0 },
              {
                x: 42 + i * 16,
                y: 78 + i * 14,
                rotation: 52 + i * 18,
                keyframes: [
                  { opacity: 0.72, duration: 1.4, ease: 'sine.out' },
                  { opacity: 0.58, duration: 2.6, ease: 'sine.inOut' },
                  { opacity: 0, duration: 1.8, ease: 'sine.in' },
                ],
                duration: 5.8 + i * 1.3,
                delay: i * 1.9,
                ease: 'sine.inOut',
                repeat: -1,
              }
            )
          );
        });
      }

      ambientMap.set(index, list);
      return list;
    }

    function syncAmbient(index) {
      pauseAllAmbient();
      if (reduceMotion) {
        if (index === 4 && batheFx) batheFx.renderStatic();
        return;
      }
      const list = ensureAmbient(index);
      list.forEach((t) => t.play());
      if (index === 4 && batheFx) {
        batheFx.start();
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

      if (index === 2) {
        const leftTree = slide.querySelector('.garden-canopy--left');
        const rightTree = slide.querySelector('.garden-canopy--right');
        const tables = slide.querySelector('.garden-tables');
        const reveals = slide.querySelectorAll('[data-reveal]');

        tl.fromTo(
          leftTree,
          { x: -24, y: 36 * dir, autoAlpha: 0 },
          { x: 0, y: 0, autoAlpha: 1, duration: 0.82, ease: 'power3.out' },
          0.1
        )
          .fromTo(
            rightTree,
            { x: 24, y: 36 * dir, autoAlpha: 0 },
            { x: 0, y: 0, autoAlpha: 1, duration: 0.82, ease: 'power3.out' },
            0.14
          )
          .fromTo(
            tables,
            { y: 44 * dir, scale: 0.96, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.78, ease: 'power3.out' },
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

      // Stops 3 (Still Austin photos) & 4 (Bathe borderless volcanic stones + live water/steam canvas)
      const frames = slide.querySelectorAll('[data-parallax]');
      const reveals = slide.querySelectorAll('[data-reveal]');

      if (index === 4 && batheFx) {
        batheFx.start();
      }

      frames.forEach((frame, i) => {
        const mult = Number(frame.dataset.parallax) || 1.25;
        tl.fromTo(
          frame,
          { y: yIn * mult, scale: 0.965, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.78, ease: 'power3.out' },
          0.12 + i * 0.08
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
            gsap.set(
              outgoing.querySelectorAll('[data-parallax], [data-reveal], .vinyl-slot, .cover-line, .leona-band, .garden-canopy, .garden-tables'),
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
