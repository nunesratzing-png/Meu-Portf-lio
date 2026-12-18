document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const interactive = finePointer && !reduceMotion;

  /* ===== Preloader (apenas na primeira entrada da sessão) ===== */
  const preloader = document.getElementById('preloader');

  if (preloader && !reduceMotion) {
    document.body.style.overflow = 'hidden';
    const preName = preloader.querySelector('.pre-name');
    const preLine = preloader.querySelector('.pre-line');
    const duration = 1080;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const seg = p * 3;
      const i = Math.min(Math.floor(seg), 2);
      const t = seg - i;
      const reveal = ((i + t) / 3) * 100;
      if (preName) preName.style.clipPath = `inset(-30% ${100 - reveal}% -30% -2%)`;
      if (preLine) {
        preLine.style.opacity = p < 1 ? '1' : '0';
        preLine.style.transform = `translateX(${(t * 230) - 115}%)`;
      }
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        if (preName) preName.style.clipPath = '';
        preloader.classList.add('dot-in');
        document.documentElement.classList.add('ready');
        setTimeout(() => {
          preloader.classList.add('done');
          document.body.classList.add('loaded');
          document.body.style.overflow = '';
          setTimeout(() => preloader.remove(), 900);
        }, 780);
      }
    };
    requestAnimationFrame(step);
  } else {
    if (preloader) preloader.remove();
    document.body.classList.add('loaded');
    document.documentElement.classList.add('ready');
  }

  /* ===== Cortina de transição: abertura no destino ===== */
  const transition = document.getElementById('transition');
  const justNav = sessionStorage.getItem('nav') === '1';
  if (transition && justNav) {
    sessionStorage.removeItem('nav');
    document.documentElement.classList.add('ready');
    transition.classList.add('instant', 'cover');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      transition.classList.remove('instant');
      transition.classList.add('reveal');
      setTimeout(() => transition.remove(), 850);
    }));
  } else if (transition && !preloader) {
    transition.remove();
  }

  /* ===== Lenis (rolagem com inércia) ===== */
  let lenis = null;
  if (interactive && window.Lenis) {
    document.documentElement.style.scrollBehavior = 'auto';
    lenis = new Lenis({ duration: 1.15 });
    const raf = (t) => {
      lenis.raf(t);
      updateWords();
      updateMethod();
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (id.length < 2) return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        lenis.scrollTo(el, { offset: -110 });
      });
    });
  }

  /* ===== Barra de progresso ===== */
  const progress = document.querySelector('.progress');
  if (progress) {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  /* ===== Menu ===== */
  const dock = document.getElementById('dock');
  const dockBurger = document.getElementById('dockBurger');
  if (dock && dockBurger) {
    dockBurger.addEventListener('click', () => {
      const open = dock.classList.toggle('open');
      dockBurger.setAttribute('aria-expanded', String(open));
    });
    dock.querySelectorAll('.dock-menu a').forEach((a) => {
      a.addEventListener('click', () => {
        dock.classList.remove('open');
        dockBurger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', (e) => {
      if (dock.classList.contains('open') && !dock.contains(e.target)) {
        dock.classList.remove('open');
        dockBurger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ===== Scroll reveal ===== */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        reveal.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  /* ===== Contadores animados ===== */
  const animate = (el) => {
    const target = parseFloat(String(el.dataset.count).replace(',', '.'));
    const decimals = Number.isInteger(target) ? 0 : 1;
    const duration = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const val = target * (1 - Math.pow(1 - p, 3));
      el.textContent = val.toFixed(decimals).replace('.', ',');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animate(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach((el) => counterObserver.observe(el));

  /* ===== Revelação de texto por scroll ===== */
  const wordEls = [];
  document.querySelectorAll('.word-reveal').forEach((el) => {
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (part === '' || /^\s+$/.test(part)) {
              frag.append(part);
            } else {
              const span = document.createElement('span');
              span.className = 'w';
              span.textContent = part;
              frag.append(span);
            }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    };
    wrap(el);
    wordEls.push(el);
  });
  function updateWords() {
    if (!wordEls.length) return;
    const vh = window.innerHeight;
    wordEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const progress = Math.min(Math.max((vh * 0.82 - rect.top) / (vh * 0.45), 0), 1);
      const spans = el.querySelectorAll('.w');
      spans.forEach((span, i) => {
        const p = progress * spans.length - i;
        span.style.opacity = Math.max(0.25, Math.min(1, p));
      });
    });
  }
  window.addEventListener('scroll', () => requestAnimationFrame(updateWords), { passive: true });
  window.addEventListener('resize', updateWords);
  updateWords();

  /* ===== Linha de progresso do método ===== */
  const mFill = document.getElementById('mFill');
  const mRail = mFill ? mFill.parentElement : null;
  function updateMethod() {
    if (!mFill || !mRail) return;
    const rect = mRail.getBoundingClientRect();
    const vh = window.innerHeight;
    const passed = Math.min(Math.max(vh * 0.7 - rect.top, 0), rect.height);
    mFill.style.height = (rect.height > 0 ? (passed / rect.height) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', () => requestAnimationFrame(updateMethod), { passive: true });
  window.addEventListener('resize', updateMethod);
  updateMethod();

  /* ===== Cursor personalizado (desktop) ===== */
  if (interactive) {
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.append(dot, ring);
    document.body.classList.add('cursor-on');

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    window.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    });
    const cursorLoop = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(cursorLoop);
    };
    requestAnimationFrame(cursorLoop);

    const hoverSelector = 'a, button, summary, input, textarea, .bento-card, .case-card, .split-item, .m-step, .chan, .value, .step';
    document.addEventListener('mouseover', (e) => {
      ring.classList.toggle('grow', !!e.target.closest(hoverSelector));
    });
  }

  /* ===== Spotlight (brilho que segue o rato) ===== */
  if (finePointer) {
    document.querySelectorAll('[data-spot], .bento-card, .case-card, .chan').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        el.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });
  }

  /* ===== Painel split-screen de serviços ===== */
  const SERVICES = [
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="27" cy="27" r="18" stroke="currentColor" stroke-width="2.5"/><path d="M41 41 L56 56" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M20 27 L26 33 L36 21" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      title: 'Diagnóstico fiscal e contabilístico',
      desc: 'Leitura profunda da situação fiscal e contabilística da empresa — obrigações, riscos, provisões e oportunidades legítimas de economia — com um plano claro de onde atacar primeiro.',
      items: ['Radiografia completa das obrigações fiscais e da contabilidade', 'Mapa de riscos e oportunidades priorizado por impacto', 'Plano de regularização e optimização com prazos'],
      meta: 'Formato típico: até 1 semana',
      cta: 'Solicitar diagnóstico'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="14" cy="50" r="6" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="14" r="6" stroke="currentColor" stroke-width="2.5"/><path d="M18 46 C28 36 30 24 44 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 6"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg>',
      title: 'Planeamento e execução',
      desc: 'Do plano à prática: metas, indicadores e rotinas de gestão para que a estratégia saia do papel — e vire resultado.',
      items: ['Metas trimestrais conectadas à estratégia', 'Painel de indicadores com ritmo de gestão', 'Acompanhamento semanal lado a lado'],
      meta: 'Formato típico: 3–12 meses',
      cta: 'Montar meu plano'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M8 54 L24 38" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="24" r="14" stroke="currentColor" stroke-width="2.5"/><path d="M40 14 L40 24 L48 28" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      title: 'Eficiência operacional',
      desc: 'Redução de custos e simplificação de processos, preservando qualidade e a experiência do cliente.',
      items: ['Mapa de custos por área e atividade', 'Processos redesenhados sem desperdício', 'Indicadores de margem por serviço'],
      meta: 'Formato típico: 3–12 meses',
      cta: 'Solicitar diagnóstico'
    }
  ];

  const stage = document.getElementById('stage');
  const stageContent = document.getElementById('stageContent');
  const splitList = document.getElementById('splitList');
  if (stage && stageContent && splitList) {
    const render = (i) => {
      const s = SERVICES[i];
      stageContent.innerHTML = s.icon
        + '<h3>' + s.title + '</h3>'
        + '<p>' + s.desc + '</p>'
        + '<ul class="stage-list">' + s.items.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
        + '<span class="stage-meta">' + s.meta + '</span>'
        + '<button class="btn btn-emerald" type="button" data-drawer>' + s.cta + ' <span class="arrow">→</span></button>';
    };
    splitList.querySelectorAll('.split-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.dataset.service, 10);
        splitList.querySelectorAll('.split-item').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        stage.classList.add('switching');
        setTimeout(() => {
          render(i);
          stage.classList.remove('switching');
        }, 220);
      });
    });
  }

  /* ===== Hero: campo generativo (canvas) ===== */
  const heroCanvas = document.getElementById('heroCanvas');
  const videoToggle = document.getElementById('videoToggle');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    const media = heroCanvas.closest('.hero-media');
    const EMERALD = '16, 185, 129';
    const PETROL = '15, 61, 62';
    const POINTER_DIST = 170;
    const pointer = { x: 0, y: 0, active: false };
    let W = 0;
    let H = 0;
    let raf = null;
    let running = !reduceMotion;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const particles = [];
    const constellationPatterns = {
      dipper: {
        points: [[-0.5, 0.1], [-0.3, -0.1], [-0.05, 0], [0.2, -0.18], [0.42, 0], [0.6, -0.15], [0.05, 0.25]],
        links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]],
      },
      cassiopeia: {
        points: [[-0.45, 0.12], [-0.22, -0.16], [0, 0.14], [0.22, -0.16], [0.45, 0.12]],
        links: [[0, 1], [1, 2], [2, 3], [3, 4]],
      },
      orion: {
        points: [[-0.28, -0.28], [0.28, -0.28], [-0.16, 0], [0.16, 0], [-0.28, 0.28], [0.28, 0.28]],
        links: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]],
      },
      lyra: {
        points: [[0, -0.35], [0.28, -0.05], [0.12, 0.32], [-0.18, 0.18], [-0.28, -0.12]],
        links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
      },
      cygnus: {
        points: [[0, -0.38], [0, 0.38], [-0.34, 0], [0.34, 0], [0, 0]],
        links: [[0, 4], [4, 1], [2, 4], [4, 3]],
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
      andromeda: {
        points: [[-0.55, 0.18], [-0.35, -0.05], [-0.12, 0.08], [0.1, -0.12], [0.32, 0.04], [0.52, -0.16]],
        links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
      },
    };
    const constellations = [
      { pattern: 'andromeda', homeX: 0.24, homeY: 0.26, scale: 0.40, rotation: -0.18, vx: 0.16, vy: 0.05, phase: 0.4, alpha: 0.20 },
      { pattern: 'dipper', homeX: 0.48, homeY: 0.72, scale: 0.34, rotation: 0.10, vx: -0.12, vy: -0.06, phase: 3.9, alpha: 0.18 },
      { pattern: 'lyra', homeX: 0.88, homeY: 0.54, scale: 0.30, rotation: 0.24, vx: -0.14, vy: 0.08, phase: 1.3, alpha: 0.24 },
      { pattern: 'cassiopeia', homeX: 0.76, homeY: 0.20, scale: 0.22, rotation: 0.16, vx: -0.26, vy: 0.12, phase: 2.1, alpha: 0.58 },
      { pattern: 'cygnus', homeX: 0.36, homeY: 0.58, scale: 0.20, rotation: 0.05, vx: 0.22, vy: -0.14, phase: 3.4, alpha: 0.48 },
      { pattern: 'pleiades', homeX: 0.10, homeY: 0.52, scale: 0.18, rotation: 0.12, vx: 0.28, vy: 0.10, phase: 2.8, alpha: 0.62 },
      { pattern: 'orion', homeX: 0.52, homeY: 0.42, scale: 0.15, rotation: -0.08, vx: 0.34, vy: -0.10, phase: 4.2, alpha: 0.82 },
      { pattern: 'sagitta', homeX: 0.92, homeY: 0.32, scale: 0.12, rotation: -0.28, vx: -0.38, vy: 0.16, phase: 5.1, alpha: 0.88 },
      { pattern: 'triangulum', homeX: 0.62, homeY: 0.12, scale: 0.09, rotation: -0.15, vx: 0.40, vy: -0.08, phase: 0.9, alpha: 0.92 },
    ].map(({ pattern, ...settings }) => ({
      ...settings,
      ...constellationPatterns[pattern],
      x: 0,
      y: 0,
    }));

    const seed = () => {
      particles.length = 0;
      const count = Math.max(40, Math.min(100, Math.floor((W * H) / 18000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          r: Math.random() * 1.2 + 0.5,
          a: Math.random() * 0.35 + 0.2,
          phase: Math.random() * Math.PI * 2,
        });
      }
      for (const c of constellations) {
        c.x = c.homeX * W;
        c.y = c.homeY * H;
      }
    };

    const resize = () => {
      const rect = media.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      heroCanvas.width = Math.round(W * dpr);
      heroCanvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (!running) draw(0);
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);

      const pulse = 0.5 + 0.5 * Math.sin(t / 4200);
      const gx = W * (0.3 + 0.1 * Math.sin(t / 9000));
      const gy = H * (0.35 + 0.08 * Math.cos(t / 7000));
      const aurora = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * 0.75);
      aurora.addColorStop(0, `rgba(${EMERALD}, ${0.12 + pulse * 0.06})`);
      aurora.addColorStop(0.45, `rgba(${PETROL}, 0.16)`);
      aurora.addColorStop(1, 'rgba(9, 9, 11, 0)');
      ctx.fillStyle = aurora;
      ctx.fillRect(0, 0, W, H);

      const gx2 = W * (0.72 + 0.08 * Math.sin(t / 11000 + 1.4));
      const gy2 = H * (0.25 + 0.1 * Math.cos(t / 8500));
      const aurora2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, Math.max(W, H) * 0.55);
      aurora2.addColorStop(0, `rgba(${EMERALD}, ${0.05 + pulse * 0.04})`);
      aurora2.addColorStop(1, 'rgba(9, 9, 11, 0)');
      ctx.fillStyle = aurora2;
      ctx.fillRect(0, 0, W, H);

      for (const p of particles) {
        p.x += p.vx + Math.sin(t / 1900 + p.phase) * 0.12;
        p.y += p.vy + Math.cos(t / 2300 + p.phase * 1.3) * 0.12;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0 && dist < POINTER_DIST) {
            const force = (1 - dist / POINTER_DIST) * 0.5;
            p.x += (dx / dist) * force;
            p.y += (dy / dist) * force;
          }
        }
        if (p.x < -20) p.x = W + 20;
        if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20;
        if (p.y > H + 20) p.y = -20;
        const twinkle = 0.65 + 0.35 * Math.sin(t / 800 + p.phase);
        ctx.fillStyle = `rgba(${EMERALD}, ${p.a * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const marginX = Math.min(150, W * 0.2);
      const marginY = Math.min(120, H * 0.2);
      const baseScale = Math.max(90, Math.min(W, H));

      for (const c of constellations) {
        c.x += c.vx + Math.sin(t / 5000 + c.phase) * 0.06;
        c.y += c.vy + Math.cos(t / 5600 + c.phase) * 0.06;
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

        const rotation = c.rotation + Math.sin(t / 7000 + c.phase) * 0.08;
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        const scale = baseScale * c.scale * (1 + 0.05 * Math.sin(t / 4800 + c.phase));
        const points = c.points.map(([px, py]) => ({
          x: c.x + (px * cos - py * sin) * scale,
          y: c.y + (px * sin + py * cos) * scale,
        }));

        ctx.lineWidth = 0.8 + c.alpha * 0.5;
        ctx.strokeStyle = `rgba(${EMERALD}, ${0.34 * c.alpha})`;
        for (const [aIndex, bIndex] of c.links) {
          const a = points[aIndex];
          const b = points[bIndex];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        c.links.forEach(([aIndex, bIndex], linkIndex) => {
          const a = points[aIndex];
          const b = points[bIndex];
          const progress = (t / 2800 + linkIndex * 0.17 + c.phase) % 1;
          const px = a.x + (b.x - a.x) * progress;
          const py = a.y + (b.y - a.y) * progress;
          const alpha = (0.45 + 0.45 * Math.sin(progress * Math.PI)) * c.alpha;
          ctx.fillStyle = `rgba(220, 255, 240, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.8 * (0.75 + c.alpha * 0.45), 0, Math.PI * 2);
          ctx.fill();
        });

        points.forEach((point, pointIndex) => {
          const twinkle = 0.5 + 0.5 * Math.sin(t / 650 + c.phase + pointIndex * 1.7);
          const radius = (1.2 + twinkle * 1.3) * (0.75 + c.alpha * 0.45);
          ctx.fillStyle = `rgba(${EMERALD}, ${(0.16 + twinkle * 0.24) * c.alpha})`;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(230, 255, 244, ${(0.65 + twinkle * 0.35) * c.alpha})`;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
          ctx.fill();
          if (twinkle > 0.82 && c.alpha > 0.45) {
            ctx.strokeStyle = `rgba(230, 255, 244, ${(twinkle - 0.82) * 1.8 * c.alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(point.x - 4, point.y);
            ctx.lineTo(point.x + 4, point.y);
            ctx.moveTo(point.x, point.y - 4);
            ctx.lineTo(point.x, point.y + 4);
            ctx.stroke();
          }
        });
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
    };

    const setToggle = () => {
      if (!videoToggle) return;
      videoToggle.textContent = running ? '❚❚' : '▶';
      videoToggle.setAttribute('aria-pressed', String(running));
      videoToggle.setAttribute('aria-label', running ? 'Pausar animação de fundo' : 'Retomar animação de fundo');
    };

    if (videoToggle) {
      videoToggle.addEventListener('click', () => {
        running = !running;
        setToggle();
        if (running) start();
        else {
          stop();
          draw(performance.now());
        }
      });
    }

    if ('IntersectionObserver' in window && media) {
      new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
          if (visible) start();
          else stop();
        },
        { threshold: 0.02 }
      ).observe(media);
    }

    if (interactive && media) {
      const hero = media.closest('.hero');
      hero.addEventListener('pointermove', (event) => {
        const rect = heroCanvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active = true;
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        pointer.active = false;
      }, { passive: true });
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    setToggle();
    if (reduceMotion) draw(0);
    else start();
  }

  /* ===== Gaveta lateral de agendamento ===== */
  const drawer = document.getElementById('drawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  const drawerClose = document.getElementById('drawerClose');
  const drawerForm = document.getElementById('drawerForm');
  const openDrawer = () => {
    if (!drawer) return;
    drawer.classList.add('open');
    drawerOverlay.classList.add('on');
    drawer.setAttribute('aria-hidden', 'false');
  };
  const closeDrawer = () => {
    if (!drawer) return;
    drawer.classList.remove('open');
    drawerOverlay.classList.remove('on');
    drawer.setAttribute('aria-hidden', 'true');
  };
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-drawer]');
    if (trigger) {
      e.preventDefault();
      openDrawer();
      return;
    }
    if (e.target.closest('.nav-cta')) {
      e.preventDefault();
      openDrawer();
    }
  });
  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  if (drawerOverlay) drawerOverlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });
  if (drawerForm) {
    drawerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(drawerForm);
      const msg = 'Olá! O meu nome é ' + (data.get('nome') || '') + '. '
        + (data.get('msg') || 'Gostaria de agendar uma conversa.')
        + ' (E-mail: ' + (data.get('email') || '') + ')';
      window.open('https://wa.me/244935592496?text=' + encodeURIComponent(msg), '_blank');
      drawerForm.reset();
      closeDrawer();
      showToast('Mensagem pronta no WhatsApp — é só enviar ✓');
    });
  }

  /* ===== Preview de cases que segue o rato ===== */
  const floatEl = document.getElementById('caseFloat');
  if (floatEl) {
    const img = floatEl.querySelector('img');
    const num = floatEl.querySelector('.cf-num');
    let fx = 0;
    let fy = 0;
    let tx = 0;
    let ty = 0;
    let moveRaf = null;
    const move = () => {
      fx += (tx - fx) * 0.12;
      fy += (ty - fy) * 0.12;
      floatEl.style.transform = 'translate3d(' + fx + 'px,' + fy + 'px,0)';
      if (Math.abs(tx - fx) > 0.5 || Math.abs(ty - fy) > 0.5) {
        moveRaf = requestAnimationFrame(move);
      } else {
        moveRaf = null;
      }
    };
    document.querySelectorAll('.case-row').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        floatEl.classList.add('on');
        const res = row.querySelector('.case-result');
        if (num && res) num.textContent = res.textContent;
        if (img) {
          img.style.display = '';
          img.src = row.dataset.img || 'img/case-1.jpg';
        }
      });
      row.addEventListener('mousemove', (e) => {
        tx = e.clientX + 32;
        ty = e.clientY - 100;
        if (moveRaf === null) moveRaf = requestAnimationFrame(move);
      });
      row.addEventListener('mouseleave', () => {
        floatEl.classList.remove('on');
      });
    });
  }

  /* ===== Showreel (página Cases) ===== */
  const reel = document.getElementById('reel');
  if (reel) {
    const fail = () => reel.closest('.video-frame').classList.add('no-video');
    reel.addEventListener('error', fail);
    if (reel.error) fail();
  }

  /* ===== Busca do site — command palette (Ctrl+K ou /) ===== */
  const SEARCH_INDEX = [
    { t: 'Início — Decisões melhores, resultados mensuráveis', d: 'Visão geral, números e frentes de trabalho', u: 'index.html', k: 'início home hero números bento marquee' },
    { t: 'Diagnóstico fiscal e contabilístico', d: 'Radiografia fiscal e contabilística, mapa de riscos e plano de regularização', u: 'servicos.html', k: 'diagnóstico fiscal contabilístico análise riscos plano até 1 semana' },
    { t: 'Planeamento e execução', d: 'Metas, indicadores e rotinas de gestão', u: 'servicos.html', k: 'planeamento execução metas indicadores gestão 3-12 meses' },
    { t: 'Eficiência operacional', d: 'Redução de custos e simplificação de processos', u: 'servicos.html', k: 'eficiência custos processos margem 3-9 meses' },
    { t: 'Mentoria de lideranças', d: 'Desenvolvimento de executivos e equipas com foco em autonomia', u: 'servicos.html', k: 'mentoria liderança executivos equipas encontros mensais' },
    { t: 'Consultoria pontual', d: 'Segunda opinião para decisões relevantes: investimento, expansão, reestruturação', u: 'servicos.html', k: 'segunda opinião decisão investimento expansão reestruturação 1-2 semanas' },
    { t: 'Método de trabalho', d: 'Escuta, plano, execução e autonomia — em 4 etapas', u: 'servicos.html', k: 'método processo etapas como funciona acompanhamento' },
    { t: 'Preços e formatos de contratação', d: 'Como funcionam projecto, retainer e hora', u: 'servicos.html', k: 'preço preço valores contratação retainer hora projecto faq orçamento' },
    { t: 'Primeiro contacto — como funciona', d: 'Conversa de 30 minutos, sem custo e sem compromisso', u: 'contacto.html', k: 'contacto conversa inicial gratuita 30 minutos faq' },
    { t: 'Sobre mim', d: 'Trajetória, formação e filosofia de trabalho', u: 'sobre.html', k: 'sobre biografia trajetória formação certificações mba' },
    { t: 'Linha do tempo da carreira', d: 'Marcos da trajetória profissional ano a ano', u: 'sobre.html', k: 'linha do tempo carreira marcos história timeline' },
    { t: 'Valores', d: 'Rigor, honestidade, parceria e autonomia', u: 'sobre.html', k: 'valores princípios rigor honestidade parceria autonomia' },
    { t: 'Case: Receita em 12 meses (+32%)', d: 'Reprecificação, rotina comercial e foco nas contas certas', u: 'cases.html', k: 'case receita +32% comercial pricing indústria' },
    { t: 'Case: Custos operacionais (-18%)', d: 'Revisão de contratos, processos e indicadores por área', u: 'cases.html', k: 'case custos -18% operações serviços compras' },
    { t: 'Case: Velocidade de entrega (3x)', d: 'Nova rotina de gestão e indicadores na equipa comercial', u: 'cases.html', k: 'case velocidade entrega 3x ciclo venda comercial' },
    { t: 'Depoimentos de clientes', d: 'O que dizem quem já trabalhou comigo', u: 'cases.html', k: 'depoimentos clientes recomendações avaliações' },
    { t: 'Showreel em vídeo', d: 'Apresentação em vídeo dos trabalhos e resultados', u: 'cases.html', k: 'vídeo showreel apresentação reel' },
    { t: 'Agendar uma conversa', d: 'Calendário, WhatsApp e e-mail — direto e sem burocracia', u: 'contacto.html', k: 'agendar conversa contacto calendly whatsapp email e-mail reunião' },
    { t: 'Canais: LinkedIn, Instagram e Talk C-Level', d: 'Onde acompanhar meu conteúdo e bastidores', u: 'contacto.html', k: 'linkedin instagram youtube redes sociais talk c-level seguir conteúdo' },
    { t: 'Insights — artigos, notícias e biblioteca', d: 'O que penso, o que aprendi e o que recomendo', u: 'insights.html', k: 'insights artigos notícias biblioteca livros feitos' },
    { t: 'Artigo: O custo invisível da decisão tardia', d: 'Como medir o preço de adiar decisões difíceis', u: 'insights.html', k: 'artigo decisão estratégia custo tardia' },
    { t: 'Artigo: Indicadores que enganam', d: 'Como ler métricas sem cair nas armadilhas', u: 'insights.html', k: 'artigo indicadores métricas gestão kpi' },
    { t: 'Artigo: Consultoria não é relatório', d: 'Condução, ritmo e acompanhamento valem mais que PDF', u: 'insights.html', k: 'artigo consultoria relatório método condução' },
    { t: 'Notícias e novidades', d: 'Cases publicados, agenda e programas novos', u: 'insights.html', k: 'notícias novidades agenda vagas novidade' },
    { t: 'Biblioteca de livros', d: 'Rumelt, Kahneman, Goldratt e outras leituras essenciais', u: 'insights.html', k: 'livros biblioteca leitura recomendação rumelt kahneman goldratt okr' },
    { t: 'Cursos — formação que muda a prática', d: 'Turmas abertas, in-company e mentoria técnica em tributos e contabilidade', u: 'cursos.html', k: 'cursos formação turma formação capacitação' },
    { t: 'Curso: Planeamento Tributário na Prática', d: 'Forma de tributação, elisão lícita e casos reais — 12h, turma aberta', u: 'cursos.html', k: 'curso planeamento tributário imposto elisão lucro real presumido' },
    { t: 'Curso: Reforma Tributária para Empresas', d: 'CBS, IBS, transição e impacto em preços e sistemas — 8h, in-company', u: 'cursos.html', k: 'curso reforma tributária iva cbs ibs transição' },
    { t: 'Curso: SPED e Escrituração Digital sem Dor', d: 'Obrigações acessórias, erros comuns e rotina de fecho — 10h online', u: 'cursos.html', k: 'curso sped escrituração digital obrigações acessórias ecd ecf efd' },
    { t: 'Curso: Contabilidade de Gestão para Decisores', d: 'Margem, ponto de equilíbrio e o painel do dono — 8h, turma aberta', u: 'cursos.html', k: 'curso contabilidade de gestão indicadores margem fluxo caixa' },
    { t: 'Curso: Rotina Fiscal Mês a Mês', d: 'Calendário de obrigações e checklist de fecho — 6h, turma aberta', u: 'cursos.html', k: 'curso rotina fiscal calendário obrigações fecho guias' },
    { t: 'Formação in-company à medida', d: 'Diagnóstico da equipa e percurso personalizado com os seus casos', u: 'cursos.html', k: 'in-company formação à medida empresa equipa' },
    { t: 'Talk C-Level — o podcast', d: 'Conversas com quem decide: impostos, gestão e bastidores do C-Level', u: 'podcast.html', k: 'podcast talk c-level episódios ouvir áudio entrevista' },
    { t: 'Episódios do Talk C-Level', d: 'Reforma tributária, créditos fiscais, contabilidade de gestão e mais', u: 'podcast.html', k: 'episódio podcast reform tributária créditos cfo' },
    { t: 'Onde seguir o podcast', d: 'YouTube e Instagram do Talk C-Level', u: 'podcast.html', k: 'youtube instagram talk c-level podcast plataformas seguir ouvir' },
    { t: 'Ser convidado no Talk C-Level', d: 'CFOs, directores e especialistas com casos reais — entre em contacto', u: 'podcast.html', k: 'convidado podcast entrevista c-level caso real' }
  ];

  const searchOverlay = document.createElement('div');
  searchOverlay.className = 'search-overlay';
  searchOverlay.innerHTML = '<div class="search-panel" role="dialog" aria-label="Busca do site">'
    + '<div class="search-head"><span class="s-icon" aria-hidden="true">⌕</span>'
    + '<input class="search-input" id="searchInput" type="text" placeholder="Pesquisar serviços, cases, páginas..." autocomplete="off" />'
    + '<kbd>esc</kbd></div>'
    + '<div class="search-results" id="searchResults"></div>'
    + '<div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>↵</kbd> abrir</span><span><kbd>esc</kbd> fechar</span></div>'
    + '</div>';
  document.body.append(searchOverlay);

  const searchInput = searchOverlay.querySelector('#searchInput');
  const searchResults = searchOverlay.querySelector('#searchResults');
  let searchOpen = false;
  let searchActive = 0;
  let searchMatches = [];

  const pageLabel = (u) => {
    if (u === 'index.html') return 'Início';
    if (u === 'sobre.html') return 'Sobre';
    if (u === 'servicos.html') return 'Serviços';
    if (u === 'cases.html') return 'Cases';
    if (u === 'insights.html') return 'Insights';
    if (u === 'cursos.html') return 'Cursos';
    if (u === 'podcast.html') return 'Podcast';
    return 'Contacto';
  };

  const renderSearch = () => {
    const q = searchInput.value.trim().toLowerCase();
    searchMatches = q === ''
      ? SEARCH_INDEX.slice(0, 6)
      : SEARCH_INDEX.filter((item) => (item.t + ' ' + item.d + ' ' + item.k).toLowerCase().includes(q)).slice(0, 8);
    searchActive = 0;
    if (!searchMatches.length) {
      searchResults.innerHTML = '<p class="search-empty">Nada encontrado para "' + searchInput.value.trim() + '". Tente "diagnóstico", "cases" ou "contacto".</p>';
      return;
    }
    searchResults.innerHTML = searchMatches.map((item, i) =>
      '<button class="search-item' + (i === 0 ? ' active' : '') + '" type="button" data-i="' + i + '">'
      + '<span class="si-title">' + item.t + '</span>'
      + '<span class="si-desc">' + item.d + '</span>'
      + '<span class="si-page">' + pageLabel(item.u) + '</span>'
      + '</button>'
    ).join('');
    searchResults.querySelectorAll('.search-item').forEach((btn) => {
      btn.addEventListener('click', () => goSearch(parseInt(btn.dataset.i, 10)));
    });
  };

  const setActiveSearch = () => {
    searchResults.querySelectorAll('.search-item').forEach((btn, i) => {
      btn.classList.toggle('active', i === searchActive);
      if (i === searchActive) btn.scrollIntoView({ block: 'nearest' });
    });
  };

  const goSearch = (i) => {
    const item = searchMatches[i];
    if (!item) return;
    closeSearch();
    sessionStorage.setItem('nav', '1');
    window.location.href = item.u;
  };

  const openSearch = () => {
    searchOpen = true;
    searchOverlay.classList.add('open');
    searchInput.value = '';
    renderSearch();
    setTimeout(() => searchInput.focus(), 30);
  };
  const closeSearch = () => {
    searchOpen = false;
    searchOverlay.classList.remove('open');
  };
  searchOverlay.addEventListener('click', (e) => {
    if (e.target === searchOverlay) closeSearch();
  });
  searchInput.addEventListener('input', renderSearch);

  const searchTrigger = document.createElement('button');
  searchTrigger.className = 'search-trigger';
  searchTrigger.type = 'button';
  searchTrigger.setAttribute('aria-label', 'Pesquisar no site (Ctrl+K)');
  searchTrigger.innerHTML = '<span class="s-icon" aria-hidden="true">⌕</span><span class="s-label">Pesquisar</span><kbd>/</kbd>';
  searchTrigger.addEventListener('click', openSearch);
  const dockBurgerEl = document.getElementById('dockBurger');
  if (dock && dockBurgerEl) {
    dock.insertBefore(searchTrigger, dockBurgerEl);
  } else {
    document.body.prepend(searchTrigger);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchOpen) closeSearch(); else openSearch();
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.key === '/' && !typing && !searchOpen) {
      e.preventDefault();
      openSearch();
      return;
    }
    if (!searchOpen) return;
    if (e.key === 'Escape') { closeSearch(); return; }
    if (e.key === 'ArrowDown' && searchMatches.length) {
      e.preventDefault();
      searchActive = Math.min(searchActive + 1, searchMatches.length - 1);
      setActiveSearch();
    }
    if (e.key === 'ArrowUp' && searchMatches.length) {
      e.preventDefault();
      searchActive = Math.max(searchActive - 1, 0);
      setActiveSearch();
    }
    if (e.key === 'Enter') { goSearch(searchActive); }
  });

  /* ===== Toast de confirmação ===== */
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let toastTimer = null;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3800);
  };

  /* ===== Voltar ao topo ===== */
  const toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.type = 'button';
  toTop.setAttribute('aria-label', 'Voltar ao topo');
  toTop.innerHTML = '↑';
  document.body.append(toTop);
  const toggleToTop = () => toTop.classList.toggle('show', window.scrollY > 600);
  window.addEventListener('scroll', toggleToTop, { passive: true });
  toggleToTop();
  toTop.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ===== Interceptação de links internos (cortina de transição) ===== */
  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (link.classList.contains('nav-cta') || link.closest('[data-drawer]')) return;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (transition && !reduceMotion) {
        transition.classList.add('cover', 'fly');
        sessionStorage.setItem('nav', '1');
        setTimeout(() => { window.location.href = href; }, 2300);
      } else {
        document.body.classList.add('leaving');
        setTimeout(() => { window.location.href = href; }, 350);
      }
    });
  });
});
