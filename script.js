/* ============================================================
   SEU NOME — CONSULTORIA ESTRATÉGICA
   Interações: preloader, transições, navegação, contadores,
   frentes de trabalho, método, cases, gaveta e micro-interações.
   ============================================================ */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WHATSAPP_NUMBER = '5511999999999';

  /* ---------- Lenis Smooth Scroll ---------- */
  const initLenis = () => {
    if (prefersReducedMotion || typeof window.Lenis === 'undefined') return;
    const lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  };

  /* ---------- Preloader cinematográfico ---------- */
  const initPreloader = () => {
    const preloader = document.getElementById('preloader');
    const count = document.getElementById('preloaderCount');
    if (!preloader || !count) return;

    const seenThisSession = sessionStorage.getItem('sn_visited') === '1';

    if (seenThisSession || prefersReducedMotion) {
      preloader.remove();
      return;
    }

    sessionStorage.setItem('sn_visited', '1');
    document.documentElement.style.overflow = 'hidden';

    const duration = 1100;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      count.textContent = Math.round(progress * 100);
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        preloader.classList.add('is-done');
        document.documentElement.style.overflow = '';
        setTimeout(() => preloader.remove(), 950);
      }
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Transição entre páginas ---------- */
  const initPageTransitions = () => {
    const curtain = document.getElementById('curtain');
    if (!curtain || prefersReducedMotion) return;

    const isInternalPage = (href) =>
      href && !href.startsWith('http') && !href.startsWith('#') && /\.html(\?.*)?(#.*)?$/.test(href) &&
      !href.startsWith('mailto:') && !href.startsWith('tel:');

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (!link || link.target === '_blank') return;
      const href = link.getAttribute('href');
      if (!isInternalPage(href)) return;

      event.preventDefault();
      curtain.classList.add('is-entering');
      setTimeout(() => { window.location.href = href; }, 520);
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted && curtain.classList.contains('is-leaving')) {
        curtain.classList.remove('is-leaving');
      }
    });
  };

  /* ---------- Cursor personalizado ---------- */
  const initCursor = () => {
    if (!window.matchMedia('(pointer: fine)').matches || prefersReducedMotion) return;
    const cursor = document.getElementById('cursor');
    if (!cursor) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let x = targetX;
    let y = targetY;

    window.addEventListener('mousemove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
    });

    const render = () => {
      x += (targetX - x) * 0.18;
      y += (targetY - y) * 0.18;
      cursor.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(render);
    };
    render();

    const hoverSelector = 'a, button, [role="tab"], input, textarea, [data-cursor]';
    document.addEventListener('mouseover', (event) => {
      if (event.target.closest(hoverSelector)) cursor.classList.add('is-active');
    });
    document.addEventListener('mouseout', (event) => {
      if (event.target.closest(hoverSelector)) cursor.classList.remove('is-active');
    });
  };

  /* ---------- Navegação mobile ---------- */
  const initMobileNav = () => {
    const burger = document.getElementById('navBurger');
    const drawer = document.getElementById('navDrawer');
    if (!burger || !drawer) return;

    const setOpen = (open) => {
      drawer.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    };

    burger.addEventListener('click', () => setOpen(!drawer.classList.contains('is-open')));
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  };

  /* ---------- Scroll reveal ---------- */
  const initReveal = () => {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (prefersReducedMotion) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const delay = entry.target.dataset.revealDelay || 0;
        entry.target.style.setProperty('--reveal-delay', `${delay}ms`);
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    items.forEach((item) => observer.observe(item));
  };

  /* ---------- Contadores animados ---------- */
  const initCounters = () => {
    const counters = document.querySelectorAll('.count');
    if (!counters.length) return;

    const animate = (el) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      if (prefersReducedMotion) {
        el.textContent = target;
        return;
      }
      const duration = 1600;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    counters.forEach((counter) => observer.observe(counter));
  };

  /* ---------- Frentes de trabalho (split panel) ---------- */
  const initServices = () => {
    const stage = document.getElementById('serviceStageInner');
    if (!stage) return;

    const iconBriefcase = '<svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="14" width="36" height="26" rx="4"/><path d="M18 14v-4a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v4M6 24h36"/></svg>';
    const iconCompass = '<svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><circle cx="24" cy="24" r="18"/><path d="M31 17l-4.5 9.5L17 31l4.5-9.5L31 17z"/></svg>';
    const iconGear = '<svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><circle cx="24" cy="24" r="7"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4.2 4.2M32.8 32.8L37 37M37 11l-4.2 4.2M15.2 32.8L11 37"/></svg>';

    const services = [
      {
        icon: iconBriefcase,
        title: 'Diagnóstico estratégico',
        desc: 'Uma leitura fria e completa do negócio: mercado, números, time e operação. O ponto de partida para decisões que não podem ser adiadas.',
        deliverables: ['Mapa de oportunidades', 'Matriz de prioridades', 'Relatório executivo'],
        duration: 'Duração típica · 2–3 semanas'
      },
      {
        icon: iconCompass,
        title: 'Planejamento e execução',
        desc: 'Do plano à prática: metas claras, rotinas de gestão e presença semanal junto ao time até o resultado se tornar rotina.',
        deliverables: ['Roadmap trimestral', 'OKRs e indicadores', 'Rotinas de gestão'],
        duration: 'Duração típica · 3–6 meses'
      },
      {
        icon: iconGear,
        title: 'Eficiência operacional',
        desc: 'Menos desperdício, mais margem. Redesenho de processos, custos sob controle e autonomia para o time sustentar o ganho.',
        deliverables: ['Diagnóstico de processos', 'Plano de redução de custos', 'Automação de rotinas'],
        duration: 'Duração típica · 6–10 semanas'
      }
    ];

    const render = (index) => {
      const service = services[index];
      stage.innerHTML = `
        <div class="split__stage-icon">${service.icon}</div>
        <h3 class="split__stage-title">${service.title}</h3>
        <p class="split__stage-desc">${service.desc}</p>
        <ul class="split__stage-list">${service.deliverables.map((item) => `<li>${item}</li>`).join('')}</ul>
        <div class="split__stage-foot">
          <span class="label label--muted" style="color:rgba(250,250,250,0.45)">${service.duration}</span>
          <button class="btn btn--emerald js-open-drawer" type="button">Solicitar diagnóstico →</button>
        </div>`;
    };

    const tabs = document.querySelectorAll('.split__item');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const index = parseInt(tab.dataset.service, 10);
        tabs.forEach((item) => {
          item.classList.toggle('is-active', item === tab);
          item.setAttribute('aria-selected', String(item === tab));
        });
        stage.classList.add('is-fading');
        setTimeout(() => {
          render(index);
          stage.classList.remove('is-fading');
        }, prefersReducedMotion ? 0 : 180);
      });
    });

    render(0);
  };

  /* ---------- Linha de progresso do método ---------- */
  const initMethodProgress = () => {
    const steps = document.getElementById('methodSteps');
    const progress = document.getElementById('methodProgress');
    if (!steps || !progress) return;

    const update = () => {
      const rect = steps.getBoundingClientRect();
      const viewport = window.innerHeight;
      const total = rect.height;
      const visible = Math.min(Math.max(viewport * 0.75 - rect.top, 0), total);
      progress.style.height = `${(visible / total) * 100}%`;
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  };

  /* ---------- Spotlight glow nos cases ---------- */
  const initSpotlight = () => {
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('mousemove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    });
  };

  /* ---------- Controlo do vídeo do hero ---------- */
  const initVideoToggle = () => {
    const video = document.getElementById('heroVideo');
    const toggle = document.getElementById('videoToggle');
    if (!video || !toggle) return;

    toggle.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
        toggle.classList.remove('is-paused');
        toggle.setAttribute('aria-pressed', 'false');
        toggle.setAttribute('aria-label', 'Pausar vídeo');
      } else {
        video.pause();
        toggle.classList.add('is-paused');
        toggle.setAttribute('aria-pressed', 'true');
        toggle.setAttribute('aria-label', 'Reproduzir vídeo');
      }
    });
  };

  /* ---------- Gaveta de agendamento ---------- */
  const initDrawer = () => {
    const drawer = document.getElementById('quickDrawer');
    const overlay = document.getElementById('drawerOverlay');
    if (!drawer || !overlay) return;

    const open = () => {
      overlay.hidden = false;
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        overlay.classList.add('is-open');
      });
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      drawer.classList.remove('is-open');
      overlay.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      setTimeout(() => { overlay.hidden = true; }, 420);
    };

    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('.js-open-drawer');
      if (trigger) {
        event.preventDefault();
        open();
      }
    });

    document.getElementById('drawerClose')?.addEventListener('click', close);
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) close();
    });

    const form = document.getElementById('drawerForm');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const message = [
        `Olá, sou ${data.get('nome')}.`,
        `Gostaria de agendar uma conversa sobre consultoria estratégica.`,
        `Desafio principal: ${data.get('desafio')}`,
        `E-mail: ${data.get('email')}`
      ].join('\n');
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank', 'noopener');
      form.reset();
      close();
    });
  };

  /* ---------- Arranque ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initPageTransitions();
    initLenis();
    initCursor();
    initMobileNav();
    initReveal();
    initCounters();
    initServices();
    initMethodProgress();
    initSpotlight();
    initVideoToggle();
    initDrawer();
  });
})();
