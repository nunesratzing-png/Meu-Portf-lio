window.initHeroCanvas = () => {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas || canvas.dataset.heroInitialized) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.dataset.heroInitialized = 'true';

  const media = canvas.closest('.hero-media') || canvas.parentElement;
  const toggle = document.getElementById('videoToggle');
  const hominid = document.getElementById('hominid');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const interactive = window.matchMedia('(pointer: fine)').matches && !reduceMotion;
  const EMERALD = '16, 185, 129';
  const PETROL = '15, 61, 62';
  const STAR = '230, 255, 244';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const meteors = [];
  let earthTexture = null;
  let cloudsTexture = null;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let W = 0;
  let H = 0;
  let raf = null;
  let running = !reduceMotion;
  let visible = true;
  let lastTime = null;
  let nextMeteorAt = 1200;

  const prepareTexture = (image) => {
    const wrapped = document.createElement('canvas');
    wrapped.width = image.width * 2;
    wrapped.height = image.height;
    const wrappedCtx = wrapped.getContext('2d');
    wrappedCtx.drawImage(image, 0, 0);
    wrappedCtx.drawImage(image, image.width, 0);
    return wrapped;
  };

  const loadTexture = (src, onload) => {
    const image = new Image();
    image.onload = () => onload(prepareTexture(image));
    image.src = src;
  };

  const patterns = {
    andromeda: {
      points: [[-0.55, 0.18], [-0.35, -0.05], [-0.12, 0.08], [0.1, -0.12], [0.32, 0.04], [0.52, -0.16]],
      links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    },
    lyra: {
      points: [[0, -0.35], [0.28, -0.05], [0.12, 0.32], [-0.18, 0.18], [-0.28, -0.12]],
      links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
    },
    cassiopeia: {
      points: [[-0.45, 0.12], [-0.22, -0.16], [0, 0.14], [0.22, -0.16], [0.45, 0.12]],
      links: [[0, 1], [1, 2], [2, 3], [3, 4]],
    },
    orion: {
      points: [[-0.28, -0.28], [0.28, -0.28], [-0.16, 0], [0.16, 0], [-0.28, 0.28], [0.28, 0.28]],
      links: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]],
    },
    pleiades: {
      points: [[-0.2, -0.1], [0.05, -0.2], [0.22, 0.02], [-0.05, 0.18], [-0.28, 0.15], [0.1, 0.28]],
      links: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [2, 5]],
    },
    sagitta: {
      points: [[-0.35, 0.2], [0, 0], [0.35, -0.2], [0.1, 0.25]],
      links: [[0, 1], [1, 2], [1, 3]],
    },
    triangulum: {
      points: [[-0.3, 0.25], [0.32, 0.18], [0, -0.32]],
      links: [[0, 1], [1, 2], [2, 0]],
    },
  };

  const variants = {
    inicio: { focus: 'orion', mirror: false, offsetX: 0, offsetY: 0, scale: 1, alpha: 1, density: 1, cometRate: 1, drift: 1, tilt: 0 },
    sobre: { focus: 'andromeda', mirror: true, offsetX: 0.04, offsetY: -0.05, scale: 1.1, alpha: 1, density: 0.9, cometRate: 1.2, drift: 0.8, tilt: 0.22 },
    servicos: { focus: 'cassiopeia', mirror: false, offsetX: -0.05, offsetY: 0.06, scale: 0.95, alpha: 1, density: 1.15, cometRate: 0.9, drift: 1.2, tilt: -0.18 },
    cases: { focus: 'lyra', mirror: true, offsetX: 0.18, offsetY: 0.08, scale: 1.25, alpha: 1.1, density: 0.75, cometRate: 1.5, drift: 0.65, tilt: 0.35 },
    insights: { focus: 'pleiades', mirror: false, offsetX: 0.06, offsetY: -0.04, scale: 0.8, alpha: 1.1, density: 1.4, cometRate: 0.8, drift: 1.25, tilt: -0.28 },
    cursos: { focus: 'triangulum', mirror: true, offsetX: 0.02, offsetY: 0.08, scale: 1, alpha: 1, density: 1, cometRate: 1, drift: 1, tilt: 0.16 },
    podcast: { focus: 'sagitta', mirror: false, offsetX: -0.04, offsetY: -0.06, scale: 1.1, alpha: 1.05, density: 1.25, cometRate: 0.55, drift: 1.4, tilt: -0.24 },
    contato: { focus: 'orion', mirror: true, offsetX: 0.03, offsetY: 0.03, scale: 0.9, alpha: 0.85, density: 0.7, cometRate: 1.6, drift: 0.6, tilt: 0.1 },
  };

  const constellations = [
    { pattern: 'andromeda', homeX: 0.24, homeY: 0.26, scale: 0.36, rotation: -0.18, vx: 0.12, vy: 0.04, phase: 0.4, alpha: 0.18, depth: 0.35 },
    { pattern: 'lyra', homeX: 0.86, homeY: 0.54, scale: 0.30, rotation: 0.24, vx: -0.14, vy: 0.07, phase: 1.3, alpha: 0.22, depth: 0.45 },
    { pattern: 'cassiopeia', homeX: 0.74, homeY: 0.20, scale: 0.22, rotation: 0.16, vx: -0.22, vy: 0.10, phase: 2.1, alpha: 0.45, depth: 0.65 },
    { pattern: 'orion', homeX: 0.50, homeY: 0.42, scale: 0.16, rotation: -0.08, vx: 0.28, vy: -0.09, phase: 4.2, alpha: 0.68, depth: 0.85 },
    { pattern: 'pleiades', homeX: 0.12, homeY: 0.50, scale: 0.13, rotation: 0.12, vx: 0.30, vy: 0.08, phase: 2.8, alpha: 0.72, depth: 1.0 },
    { pattern: 'sagitta', homeX: 0.92, homeY: 0.32, scale: 0.11, rotation: -0.28, vx: -0.34, vy: 0.12, phase: 5.1, alpha: 0.82, depth: 1.1 },
    { pattern: 'triangulum', homeX: 0.62, homeY: 0.12, scale: 0.09, rotation: -0.15, vx: 0.36, vy: -0.07, phase: 0.9, alpha: 0.88, depth: 1.2 },
  ].map((settings) => ({
    ...settings,
    ...patterns[settings.pattern],
    x: 0,
    y: 0,
  }));

  const variantName = canvas.dataset.heroVariant || 'inicio';
  const variant = variants[variantName] || variants.inicio;
  for (const c of constellations) {
    const focused = c.pattern === variant.focus;
    c.homeX = (variant.mirror ? 1 - c.homeX : c.homeX) + variant.offsetX;
    c.homeY += variant.offsetY;
    c.homeX = Math.max(0.08, Math.min(0.92, c.homeX));
    c.homeY = Math.max(0.08, Math.min(0.85, c.homeY));
    c.scale = Math.min(0.5, c.scale * variant.scale * (focused ? 1.35 : 0.72));
    c.alpha = Math.min(0.95, c.alpha * variant.alpha * (focused ? 1.9 : 0.45));
    c.rotation += variant.tilt;
    c.vx *= variant.drift;
    c.vy *= variant.drift;
  }

  const seed = () => {
    particles.length = 0;
    meteors.length = 0;
    const count = Math.max(40, Math.min(160, Math.floor((W * H) / 12000 * variant.density)));
    for (let i = 0; i < count; i++) {
      const depth = Math.random();
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.24 * (0.4 + depth),
        vy: (Math.random() - 0.5) * 0.24 * (0.4 + depth),
        r: (Math.random() * 0.9 + 0.4) * (0.6 + depth * 0.8),
        a: (Math.random() * 0.3 + 0.15) * (0.45 + depth * 0.55),
        phase: Math.random() * Math.PI * 2,
        depth,
      });
    }
    for (const c of constellations) {
      c.x = c.homeX * W;
      c.y = c.homeY * H;
    }
    nextMeteorAt = 1200 * variant.cometRate;
    lastTime = null;
  };

  const resize = () => {
    const rect = media.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    draw(0);
  };

  const spawnMeteor = (t) => {
    const big = Math.random() < 0.28;
    const speed = big ? 1.25 : 1;
    meteors.push({
      x: W * (0.2 + Math.random() * 0.7),
      y: H * (0.04 + Math.random() * 0.28),
      vx: -(6 + Math.random() * 4) * speed,
      vy: (3 + Math.random() * 2) * speed,
      life: big ? 1400 : 1100,
      maxLife: big ? 1400 : 1100,
      big,
    });
    nextMeteorAt = t + (2600 + Math.random() * 3800) * variant.cometRate;
  };

  const earthContinents = [
    [
      [-168, 65], [-140, 70], [-120, 72], [-95, 75], [-80, 70], [-60, 60], [-55, 50], [-70, 45], [-80, 25], [-97, 18], [-105, 25], [-115, 32], [-125, 48], [-140, 58],
    ],
    [
      [-80, 10], [-60, 10], [-50, 0], [-35, -5], [-40, -20], [-55, -35], [-70, -55], [-75, -40], [-80, -20],
    ],
    [
      [-17, 35], [10, 37], [32, 31], [45, 12], [51, -12], [35, -35], [18, -35], [5, -25], [-10, 5],
    ],
    [
      [-10, 36], [0, 45], [20, 55], [40, 60], [60, 70], [100, 75], [140, 65], [160, 55], [140, 45], [120, 35], [105, 20], [90, 10], [75, 8], [60, 25], [45, 35], [30, 40], [10, 38],
    ],
    [
      [113, -22], [130, -12], [145, -15], [153, -28], [145, -38], [125, -35],
    ],
    [
      [-55, 60], [-40, 65], [-20, 75], [-40, 83], [-60, 80],
    ],
  ];

  const drawEarth = (t) => {
    const mobile = W < 700;
    const radius = Math.min(W, H) * (mobile ? 1.0 : 0.95);
    const top = H * (mobile ? 0.66 : 0.48);
    const cx = mobile ? W * 0.5 : W * 0.68;
    const cy = top + radius;

    const halo = ctx.createRadialGradient(cx, top, 0, cx, top, radius * 1.4);
    halo.addColorStop(0, `rgba(${EMERALD}, 0.16)`);
    halo.addColorStop(0.5, `rgba(${PETROL}, 0.10)`);
    halo.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    const ocean = ctx.createRadialGradient(cx - radius * 0.3, top + radius * 0.1, radius * 0.1, cx, cy, radius * 1.2);
    ocean.addColorStop(0, '#10B981');
    ocean.addColorStop(0.45, '#0F3D3E');
    ocean.addColorStop(1, '#09090B');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, W, H);

    const drawTextureStrips = (texture, offset, alpha) => {
      const strips = 160;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < strips; i++) {
        const x0 = -1 + (i / strips) * 2;
        const x1 = -1 + ((i + 1) / strips) * 2;
        const xMid = (x0 + x1) / 2;
        const yMax = Math.sqrt(Math.max(0, 1 - xMid * xMid));
        if (yMax <= 0) continue;
        let u = (Math.asin(xMid) / (2 * Math.PI) + 0.5 + offset) % 1;
        if (u < 0) u += 1;
        const srcX = u * (texture.width / 2);
        const srcW = texture.width / (4 * strips);
        const destX = cx + x0 * radius;
        const destW = (x1 - x0) * radius + 1;
        const destY = cy - radius * yMax;
        const destH = 2 * radius * yMax;
        ctx.drawImage(texture, srcX, 0, srcW, texture.height, destX, destY, destW, destH);
      }
      ctx.restore();
    };

    const spin = 0.8 + t / 8000;
    if (earthTexture) {
      drawTextureStrips(earthTexture, (t / 50000) % 1, 1);
    } else {
      const project = (lon, lat) => {
        const lambda = lon * Math.PI / 180 + spin;
        const phi = lat * Math.PI / 180;
        return {
          x: Math.cos(phi) * Math.sin(lambda),
          y: Math.sin(phi),
          z: Math.cos(phi) * Math.cos(lambda),
        };
      };
      const clipPolygon = (points) => {
        const result = [];
        for (let i = 0; i < points.length; i++) {
          const a = points[i];
          const b = points[(i + 1) % points.length];
          const aIn = a.z >= 0;
          const bIn = b.z >= 0;
          if (aIn) result.push(a);
          if (aIn !== bIn) {
            const ratio = a.z / (a.z - b.z);
            result.push({
              x: a.x + (b.x - a.x) * ratio,
              y: a.y + (b.y - a.y) * ratio,
              z: 0,
            });
          }
        }
        return result;
      };
      const fills = [
        'rgba(52, 211, 153, 0.42)',
        'rgba(16, 185, 129, 0.38)',
        'rgba(34, 197, 94, 0.36)',
      ];
      earthContinents.forEach((continent, index) => {
        const polygon = clipPolygon(continent.map(([lon, lat]) => project(lon, lat)));
        if (polygon.length < 3) return;
        ctx.beginPath();
        polygon.forEach((point, pointIndex) => {
          const x = cx + point.x * radius;
          const y = cy - point.y * radius;
          if (pointIndex === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = fills[index % fills.length];
        ctx.fill();
        ctx.strokeStyle = 'rgba(9, 127, 91, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    if (cloudsTexture) {
      drawTextureStrips(cloudsTexture, (t / 70000 + 0.2) % 1, 0.45);
    } else {
      const rotatePoint = (x, y, angle) => {
        const dx = x - cx;
        const dy = y - cy;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return {
          x: cx + dx * cos - dy * sin,
          y: cy + dx * sin + dy * cos,
        };
      };
      const clouds = [
        { x: -0.42, y: -0.58, rx: 0.24, ry: 0.035, rot: 0.2 },
        { x: -0.05, y: -0.48, rx: 0.30, ry: 0.04, rot: -0.15 },
        { x: 0.32, y: -0.60, rx: 0.22, ry: 0.03, rot: 0.25 },
        { x: 0.48, y: -0.42, rx: 0.18, ry: 0.03, rot: -0.2 },
      ];
      ctx.fillStyle = `rgba(${STAR}, 0.10)`;
      for (const cloud of clouds) {
        const center = rotatePoint(cx + cloud.x * radius, cy + cloud.y * radius, spin * 0.6);
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, cloud.rx * radius, cloud.ry * radius, cloud.rot + spin * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const highlight = ctx.createRadialGradient(cx - radius * 0.35, top + radius * 0.05, 0, cx - radius * 0.35, top + radius * 0.05, radius * 0.8);
    highlight.addColorStop(0, `rgba(${STAR}, 0.12)`);
    highlight.addColorStop(1, `rgba(${STAR}, 0)`);
    ctx.fillStyle = highlight;
    ctx.fillRect(0, 0, W, H);

    const shade = ctx.createRadialGradient(cx - radius * 0.35, top + radius * 0.1, radius * 0.15, cx, cy, radius * 1.15);
    shade.addColorStop(0, 'rgba(9, 9, 11, 0)');
    shade.addColorStop(0.65, 'rgba(9, 9, 11, 0.12)');
    shade.addColorStop(1, 'rgba(9, 9, 11, 0.62)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.strokeStyle = `rgba(${EMERALD}, 0.12)`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${EMERALD}, 0.65)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    const cycle = (0.35 + t / 24000) % 1;
    const theta = -Math.PI + cycle * Math.PI;
    const px = cx + Math.cos(theta) * radius;
    const py = cy + Math.sin(theta) * radius;
    const personH = Math.max(48, radius * 0.11);
    const walk = Math.sin(t / 130);
    const bob = Math.abs(Math.sin(t / 130)) * personH * 0.035;

    const hominidReady = hominid && hominid.complete && hominid.naturalWidth > 0;
    if (hominidReady) {
      const height = Math.max(140, radius * 0.32);
      const walkX = cx - radius + cycle * 2 * radius;
      const walkY = cy - Math.sqrt(Math.max(0, radius * radius - (walkX - cx) * (walkX - cx)));
      const imageBob = Math.abs(Math.sin(t / 130)) * height * 0.025;
      const sway = Math.sin(t / 130) * 2;
      hominid.style.display = 'block';
      hominid.style.height = `${height}px`;
      hominid.style.left = `${walkX}px`;
      hominid.style.top = `${walkY - imageBob}px`;
      hominid.style.transform = `translate(-50%, -100%) rotate(${sway}deg) scaleX(-1)`;
      return;
    }
    if (hominid) hominid.style.display = 'none';

    const aura = ctx.createRadialGradient(px, py - personH * 0.4, 0, px, py - personH * 0.4, personH * 1.1);
    aura.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
    aura.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(px - personH * 1.1, py - personH * 1.5, personH * 2.2, personH * 2.2);

    ctx.fillStyle = 'rgba(9, 9, 11, 0.25)';
    ctx.beginPath();
    ctx.ellipse(px, py, personH * 0.28, personH * 0.09, theta + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(theta + Math.PI / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const hip = { x: 0, y: -personH * 0.30 - bob };
    const shoulder = { x: personH * 0.16, y: -personH * 0.58 - bob };
    const kneeFront = { x: walk * personH * 0.16, y: -personH * 0.15 };
    const footFront = { x: walk * personH * 0.26, y: 0 };
    const kneeBack = { x: -walk * personH * 0.16, y: -personH * 0.15 };
    const footBack = { x: -walk * personH * 0.26, y: 0 };
    const elbowBack = { x: walk * personH * 0.14, y: -personH * 0.40 - bob };
    const handBack = { x: walk * personH * 0.24 + personH * 0.08, y: -personH * 0.18 - bob };
    const elbowFront = { x: -walk * personH * 0.14, y: -personH * 0.40 - bob };
    const handFront = { x: -walk * personH * 0.24 + personH * 0.08, y: -personH * 0.20 - bob };

    const limb = (points, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
    };
    const joint = (point, rx, ry, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(point.x, point.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    limb([hip, kneeBack, footBack], '#065F46', personH * 0.065);
    joint(kneeBack, personH * 0.045, personH * 0.045, '#065F46');
    joint(footBack, personH * 0.10, personH * 0.04, '#065F46');

    limb([shoulder, elbowBack, handBack], '#065F46', personH * 0.050);
    joint(elbowBack, personH * 0.040, personH * 0.040, '#065F46');
    joint(handBack, personH * 0.050, personH * 0.035, '#065F46');

    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.quadraticCurveTo(personH * 0.02, -personH * 0.48 - bob, shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(personH * 0.28, -personH * 0.56 - bob, personH * 0.26, -personH * 0.48 - bob);
    ctx.quadraticCurveTo(personH * 0.12, -personH * 0.38 - bob, hip.x, hip.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.moveTo(personH * 0.04, -personH * 0.34 - bob);
    ctx.quadraticCurveTo(personH * 0.10, -personH * 0.46 - bob, personH * 0.20, -personH * 0.52 - bob);
    ctx.quadraticCurveTo(personH * 0.12, -personH * 0.42 - bob, personH * 0.04, -personH * 0.34 - bob);
    ctx.closePath();
    ctx.fill();

    joint(hip, personH * 0.10, personH * 0.07, '#065F46');

    limb([hip, kneeFront, footFront], '#10B981', personH * 0.070);
    joint(kneeFront, personH * 0.045, personH * 0.045, '#34D399');
    joint(footFront, personH * 0.10, personH * 0.04, '#10B981');

    limb([shoulder, elbowFront, handFront], '#10B981', personH * 0.055);
    joint(elbowFront, personH * 0.040, personH * 0.040, '#34D399');
    joint(handFront, personH * 0.050, personH * 0.035, '#34D399');

    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.ellipse(personH * 0.30, -personH * 0.74 - bob, personH * 0.12, personH * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.ellipse(personH * 0.36, -personH * 0.70 - bob, personH * 0.08, personH * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#065F46';
    ctx.beginPath();
    ctx.moveTo(personH * 0.34, -personH * 0.76 - bob);
    ctx.lineTo(personH * 0.44, -personH * 0.73 - bob);
    ctx.lineTo(personH * 0.36, -personH * 0.70 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(personH * 0.38, -personH * 0.73 - bob, personH * 0.025, personH * 0.015, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const draw = (t) => {
    const dt = lastTime === null ? 16.67 : Math.min(50, Math.max(0, t - lastTime));
    lastTime = t;
    const step = dt / 16.67;

    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, '#09090B');
    base.addColorStop(0.55, '#0A1518');
    base.addColorStop(1, '#09090B');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const pulse = 0.5 + 0.5 * Math.sin(t / 4200);
    const gx = W * (0.3 + 0.1 * Math.sin(t / 9000));
    const gy = H * (0.35 + 0.08 * Math.cos(t / 7000));
    const aurora = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * 0.75);
    aurora.addColorStop(0, `rgba(${EMERALD}, ${0.10 + pulse * 0.05})`);
    aurora.addColorStop(0.45, `rgba(${PETROL}, 0.16)`);
    aurora.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, W, H);

    const gx2 = W * (0.72 + 0.08 * Math.sin(t / 11000 + 1.4));
    const gy2 = H * (0.25 + 0.1 * Math.cos(t / 8500));
    const aurora2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, Math.max(W, H) * 0.55);
    aurora2.addColorStop(0, `rgba(${EMERALD}, ${0.04 + pulse * 0.03})`);
    aurora2.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = aurora2;
    ctx.fillRect(0, 0, W, H);

    const nx = W * (0.5 + 0.16 * Math.sin(t / 13000 + 0.8));
    const ny = H * (0.45 + 0.12 * Math.cos(t / 10500));
    const nebula = ctx.createRadialGradient(nx, ny, 0, nx, ny, Math.max(W, H) * 0.9);
    nebula.addColorStop(0, `rgba(${PETROL}, ${0.10 + pulse * 0.04})`);
    nebula.addColorStop(0.55, `rgba(${EMERALD}, 0.035)`);
    nebula.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, W, H);

    const ease = 1 - Math.pow(0.92, step);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;

    for (const p of particles) {
      p.x += p.vx * step + Math.sin(t / 2200 + p.phase) * 0.04 * step;
      p.y += p.vy * step + Math.cos(t / 2600 + p.phase) * 0.04 * step;
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20;
      if (p.y > H + 20) p.y = -20;
      const px = p.x + pointer.x * p.depth * 14;
      const py = p.y + pointer.y * p.depth * 10;
      const twinkle = 0.7 + 0.3 * Math.sin(t / 900 + p.phase);
      ctx.fillStyle = `rgba(${EMERALD}, ${p.a * twinkle})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (variantName === 'inicio') {
      drawEarth(t);
    }

    const marginX = Math.min(180, W * 0.22);
    const marginY = Math.min(140, H * 0.22);
    const baseScale = Math.max(90, Math.min(W, H));

    for (const c of constellations) {
      if (variantName === 'inicio') continue;
      c.x += c.vx * step + Math.sin(t / 6000 + c.phase) * 0.03 * step;
      c.y += c.vy * step + Math.cos(t / 6800 + c.phase) * 0.03 * step;
      if (c.x < marginX) {
        c.x = marginX;
        c.vx = Math.abs(c.vx);
      }
      if (c.x > W - marginX) {
        c.x = W - marginX;
        c.vx = -Math.abs(c.vx);
      }
      if (c.y < marginY) {
        c.y = marginY;
        c.vy = Math.abs(c.vy);
      }
      if (c.y > H - marginY) {
        c.y = H - marginY;
        c.vy = -Math.abs(c.vy);
      }

      const rotation = c.rotation + Math.sin(t / 9000 + c.phase) * 0.06;
      const cos = Math.cos(rotation);
      const sin = Math.sin(rotation);
      const scale = baseScale * c.scale * (1 + 0.04 * Math.sin(t / 6000 + c.phase));
      const cx = c.x + pointer.x * c.depth * 18;
      const cy = c.y + pointer.y * c.depth * 12;
      const points = c.points.map(([px, py]) => ({
        x: cx + (px * cos - py * sin) * scale,
        y: cy + (px * sin + py * cos) * scale,
      }));

      const auraRadius = scale * 1.1;
      const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, auraRadius);
      aura.addColorStop(0, `rgba(${EMERALD}, ${0.04 * c.alpha})`);
      aura.addColorStop(1, 'rgba(9, 9, 11, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(cx - auraRadius, cy - auraRadius, auraRadius * 2, auraRadius * 2);

      const linePulse = 0.75 + 0.25 * Math.sin(t / 5000 + c.phase);
      ctx.lineWidth = 0.6 + c.alpha * 0.4;
      ctx.strokeStyle = `rgba(${EMERALD}, ${0.24 * c.alpha * linePulse})`;
      for (const [aIndex, bIndex] of c.links) {
        const a = points[aIndex];
        const b = points[bIndex];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      const linkIndex = Math.floor(c.phase) % c.links.length;
      const [aIndex, bIndex] = c.links[linkIndex];
      const a = points[aIndex];
      const b = points[bIndex];
      const progress = (t / 3200 + c.phase) % 1;
      const px = a.x + (b.x - a.x) * progress;
      const py = a.y + (b.y - a.y) * progress;
      const alpha = (0.35 + 0.45 * Math.sin(progress * Math.PI)) * c.alpha;
      ctx.fillStyle = `rgba(${STAR}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.4 * (0.7 + c.depth * 0.4), 0, Math.PI * 2);
      ctx.fill();

      points.forEach((point, pointIndex) => {
        const twinkle = 0.5 + 0.5 * Math.sin(t / 750 + c.phase + pointIndex * 1.9);
        const starScale = 0.65 + c.depth * 0.45;
        const radius = (0.9 + twinkle * 0.9) * starScale;
        ctx.fillStyle = `rgba(${EMERALD}, ${(0.10 + twinkle * 0.16) * c.alpha})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius * 2.6, 0, Math.PI * 2);
        ctx.fill();
        if (c.alpha > 0.6 && twinkle > 0.75) {
          ctx.fillStyle = `rgba(${STAR}, ${(twinkle - 0.75) * 0.35 * c.alpha})`;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${STAR}, ${(0.55 + twinkle * 0.45) * c.alpha})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fill();
        if (twinkle > 0.86 && c.depth > 0.8) {
          ctx.strokeStyle = `rgba(${STAR}, ${(twinkle - 0.86) * 2.5 * c.alpha})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(point.x - 5, point.y);
          ctx.lineTo(point.x + 5, point.y);
          ctx.moveTo(point.x, point.y - 5);
          ctx.lineTo(point.x, point.y + 5);
          ctx.stroke();
        }
      });
    }

    if (t >= nextMeteorAt) {
      spawnMeteor(t);
      if (Math.random() < 0.18) spawnMeteor(t);
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx * step;
      m.y += m.vy * step;
      m.life -= dt;
      if (m.life <= 0 || m.x < -120 || m.y > H + 120) {
        meteors.splice(i, 1);
        continue;
      }
      const opacity = Math.min(1, m.life / 300, 0.2 + (m.maxLife - m.life) / 150);
      const tailLength = m.big ? 16 : 12;
      const tailX = m.x - m.vx * tailLength;
      const tailY = m.y - m.vy * tailLength;
      ctx.strokeStyle = `rgba(${EMERALD}, ${0.12 * opacity})`;
      ctx.lineWidth = m.big ? 8 : 5;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      const trail = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
      trail.addColorStop(0, `rgba(${EMERALD}, 0)`);
      trail.addColorStop(0.65, `rgba(${EMERALD}, ${0.25 * opacity})`);
      trail.addColorStop(1, `rgba(${STAR}, ${0.95 * opacity})`);
      ctx.strokeStyle = trail;
      ctx.lineWidth = m.big ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      for (let j = 1; j <= 6; j++) {
        const tx = m.x - m.vx * j * (m.big ? 1.8 : 1.4);
        const ty = m.y - m.vy * j * (m.big ? 1.8 : 1.4);
        const alpha = opacity * (1 - j / 7) * 0.55;
        ctx.fillStyle = `rgba(${STAR}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(0.4, (m.big ? 1.6 : 1.2) - j * 0.15), 0, Math.PI * 2);
        ctx.fill();
      }

      const headRadius = m.big ? 12 : 8;
      const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, headRadius);
      headGlow.addColorStop(0, `rgba(${STAR}, ${0.5 * opacity})`);
      headGlow.addColorStop(1, `rgba(${EMERALD}, 0)`);
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, headRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${STAR}, ${opacity})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.big ? 2.6 : 2, 0, Math.PI * 2);
      ctx.fill();

      if (m.big) {
        ctx.strokeStyle = `rgba(${STAR}, ${0.5 * opacity})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.x - 8, m.y);
        ctx.lineTo(m.x + 8, m.y);
        ctx.moveTo(m.x, m.y - 8);
        ctx.lineTo(m.x, m.y + 8);
        ctx.stroke();
      }
    }
  };

  const loop = (t) => {
    if (!running || !visible) {
      raf = null;
      return;
    }
    draw(t);
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (raf === null && running && visible) {
      raf = requestAnimationFrame(loop);
    }
  };

  const stop = () => {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
    lastTime = null;
  };

  const setToggle = () => {
    if (!toggle) return;
    toggle.textContent = running ? '❚❚' : '▶';
    toggle.setAttribute('aria-pressed', String(running));
    toggle.setAttribute('aria-label', running ? 'Pausar animação de fundo' : 'Retomar animação de fundo');
  };

  if (toggle) {
    toggle.addEventListener('click', () => {
      running = !running;
      setToggle();
      if (running) start();
      else stop();
    });
  }

  if ('IntersectionObserver' in window && media) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) start();
      else stop();
    }, { threshold: 0 }).observe(media);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (visible) start();
  });

  if (interactive && media) {
    const hero = media.closest('.hero') || media.closest('.page-hero') || media.parentElement;
    hero.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = (event.clientX - rect.left) / rect.width - 0.5;
      pointer.ty = (event.clientY - rect.top) / rect.height - 0.5;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      pointer.tx = 0;
      pointer.ty = 0;
    }, { passive: true });
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();
  setToggle();
  if (variantName === 'inicio') {
    loadTexture('img/earth.jpg', (texture) => {
      earthTexture = texture;
      draw(0);
    });
    loadTexture('img/earth-clouds.png', (texture) => {
      cloudsTexture = texture;
      draw(0);
    });
  }
  if (!reduceMotion) start();
};
