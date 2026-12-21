document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const interactive = finePointer && !reduceMotion;

  /* ===== Hero: campo generativo (canvas) ===== */
  if (typeof window.initHeroCanvas === 'function') {
    window.initHeroCanvas();
  }

  const heroToggle = document.querySelector('[data-hero-toggle]');
  if (heroToggle) {
    const hero = heroToggle.closest('.hero');
    heroToggle.addEventListener('click', () => {
      const paused = hero.classList.toggle('hero-paused');
      heroToggle.setAttribute('aria-pressed', String(paused));
      heroToggle.setAttribute('aria-label', paused ? 'Retomar animação de fundo' : 'Pausar animação de fundo');
      heroToggle.textContent = paused ? '▶' : '❚❚';
    });
  }

  const dashboard = document.querySelector('.hero-dashboard');
  if (dashboard) {
    const tabs = dashboard.querySelectorAll('.kpi-tab');
    const labelEl = dashboard.querySelector('[data-kpi-label]');
    const valueEl = dashboard.querySelector('[data-kpi-value]');
    const deltaEl = dashboard.querySelector('[data-kpi-delta]');
    const insightEl = dashboard.querySelector('[data-kpi-insight]');
    const lineEl = dashboard.querySelector('[data-kpi-line]');
    const areaEl = dashboard.querySelector('[data-kpi-area]');
    const pointsLayer = dashboard.querySelector('[data-kpi-points]');
    const tooltipEl = dashboard.querySelector('[data-kpi-tooltip]');
    const chartSvg = dashboard.querySelector('.kpi-chart svg');
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const kpis = {
      margem: {
        label: 'Margem operacional',
        unit: '%',
        decimals: 1,
        delta: '+8,3 p.p. no ano',
        values: [24.1, 25.0, 25.8, 26.4, 27.1, 28.0, 28.6, 29.2, 30.1, 30.8, 31.5, 32.4],
        insight: 'A margem melhora 8,3 p.p. — há espaço para escalar sem aumentar custos fixos.',
        chartLabel: 'Evolução da margem operacional ao longo do ano'
      },
      eficiencia: {
        label: 'Eficiência operacional',
        unit: '%',
        decimals: 0,
        delta: '+23 p.p. no ano',
        values: [62, 64, 63, 67, 69, 72, 71, 74, 77, 79, 82, 85],
        insight: 'A eficiência ganha 23 p.p. — processos mais simples libertam capacidade.',
        chartLabel: 'Evolução da eficiência operacional ao longo do ano'
      },
      cashflow: {
        label: 'Cash flow operativo',
        unit: ' k€',
        decimals: 0,
        delta: '+36 k€ no ano',
        values: [18, 22, 20, 27, 31, 29, 36, 40, 38, 45, 49, 54],
        insight: 'O cash flow cresce 36 k€ — os resultados convertem-se melhor em numerário.',
        chartLabel: 'Evolução do cash flow operativo ao longo do ano'
      }
    };
    const formatValue = (metric, value) => `${new Intl.NumberFormat('pt-PT', {
      minimumFractionDigits: metric.decimals,
      maximumFractionDigits: metric.decimals
    }).format(value)}${metric.unit}`;
    const hideTooltip = () => { tooltipEl.hidden = true; };
    const showTooltip = (metric, coords, index) => {
      const point = coords[index];
      tooltipEl.textContent = `${months[index]} · ${formatValue(metric, metric.values[index])}`;
      tooltipEl.style.left = `${Math.min(Math.max((point.x / 600) * 100, 12), 88)}%`;
      tooltipEl.style.top = `${Math.min(Math.max((point.y / 220) * 100, 24), 76)}%`;
      tooltipEl.hidden = false;
    };
    const renderMetric = (key) => {
      const metric = kpis[key];
      if (!metric) return;
      tabs.forEach(tab => {
        const active = tab.dataset.metric === key;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-pressed', String(active));
      });
      labelEl.textContent = metric.label;
      valueEl.textContent = formatValue(metric, metric.values[metric.values.length - 1]);
      deltaEl.textContent = metric.delta;
      insightEl.textContent = metric.insight;
      chartSvg.setAttribute('aria-label', metric.chartLabel);
      const min = Math.min(...metric.values);
      const max = Math.max(...metric.values);
      const range = max - min || 1;
      const coords = metric.values.map((value, index) => ({
        x: 40 + (index * 540) / (metric.values.length - 1),
        y: 190 - ((value - min) / range) * 150
      }));
      const linePath = coords.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');
      lineEl.setAttribute('d', linePath);
      areaEl.setAttribute('d', `M ${coords[0].x} 200 ${coords.map(point => `L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ')} L ${coords[coords.length - 1].x} 200 Z`);
      pointsLayer.replaceChildren();
      coords.forEach((point, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kpi-point';
        button.style.left = `${(point.x / 600) * 100}%`;
        button.style.top = `${(point.y / 220) * 100}%`;
        button.setAttribute('aria-label', `${months[index]}: ${formatValue(metric, metric.values[index])}`);
        button.addEventListener('mouseenter', () => showTooltip(metric, coords, index));
        button.addEventListener('focus', () => showTooltip(metric, coords, index));
        button.addEventListener('click', () => showTooltip(metric, coords, index));
        button.addEventListener('mouseleave', hideTooltip);
        button.addEventListener('blur', hideTooltip);
        pointsLayer.appendChild(button);
      });
      hideTooltip();
    };
    tabs.forEach(tab => tab.addEventListener('click', () => renderMetric(tab.dataset.metric)));
    renderMetric('margem');
  }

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
