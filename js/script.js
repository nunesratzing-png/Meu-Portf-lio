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
  const heroVideo = document.querySelector('.hero-video video');
  if (heroVideo) {
    heroVideo.muted = true;
    if (reduceMotion && finePointer) {
      heroVideo.pause();
    } else {
      const playVideo = () => heroVideo.play().catch(() => {});
      playVideo();
      heroVideo.addEventListener('loadeddata', playVideo, { once: true });
      heroVideo.addEventListener('canplay', playVideo, { once: true });
    }
  }
  if (heroToggle) {
    const hero = heroToggle.closest('.hero, .page-hero');
    heroToggle.addEventListener('click', () => {
      const paused = hero.classList.toggle('hero-paused');
      heroToggle.setAttribute('aria-pressed', String(paused));
      heroToggle.setAttribute('aria-label', paused ? 'Retomar vídeo de fundo' : 'Pausar vídeo de fundo');
      heroToggle.textContent = paused ? '▶' : '❚❚';
      if (heroVideo) {
        if (paused) {
          heroVideo.pause();
        } else {
          heroVideo.play().catch(() => {});
        }
      }
    });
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
  const dockMenu = document.getElementById('dockMenu');
  if (dock && dockBurger && dockMenu) {
    const setMenuState = (open) => {
      dock.classList.toggle('open', open);
      dockBurger.setAttribute('aria-expanded', String(open));
      dockMenu.setAttribute('aria-hidden', String(!open));
    };
    dockBurger.setAttribute('aria-controls', 'dockMenu');
    setMenuState(false);
    dockBurger.addEventListener('click', () => {
      setMenuState(!dock.classList.contains('open'));
    });
    dockMenu.querySelectorAll('a, button').forEach((item) => {
      item.addEventListener('click', () => setMenuState(false));
    });
    document.addEventListener('click', (e) => {
      if (dock.classList.contains('open') && !dock.contains(e.target)) {
        setMenuState(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dock.classList.contains('open')) {
        setMenuState(false);
        dockBurger.focus();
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
      title: 'Diagnóstico',
      desc: 'Avaliação da situação fiscal, contabilística e de gestão da empresa, com identificação de riscos e prioridades.',
      items: ['Avaliação da situação fiscal e contabilística', 'Identificação de riscos e prioridades', 'Apoio à gestão da empresa'],
      cta: 'Solicitar diagnóstico'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="14" cy="50" r="6" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="14" r="6" stroke="currentColor" stroke-width="2.5"/><path d="M18 46 C28 36 30 24 44 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 6"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg>',
      title: 'Consultoria fiscal',
      desc: 'Otimização da carga fiscal, regularização de obrigações e apoio em decisões fiscais para o crescimento da empresa.',
      items: ['Otimização da carga fiscal', 'Regularização de obrigações', 'Apoio a decisões fiscais'],
      cta: 'Falar sobre consultoria fiscal'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M8 54 L24 38" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="24" r="14" stroke="currentColor" stroke-width="2.5"/><path d="M40 14 L40 24 L48 28" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      title: 'Consultoria contabilística',
      desc: 'Organização da contabilidade, fecho de contas, indicadores e apoio à gestão financeira.',
      items: ['Organização da contabilidade', 'Fecho de contas e indicadores', 'Apoio à gestão financeira'],
      cta: 'Falar sobre consultoria contabilística'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="14" cy="50" r="6" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="14" r="6" stroke="currentColor" stroke-width="2.5"/><path d="M18 46 C28 36 30 24 44 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 6"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg>',
      title: 'Mentoria',
      desc: 'Acompanhamento próximo de dirigentes e equipas para melhorar a gestão e tomar decisões com mais clareza.',
      items: ['Acompanhamento de dirigentes', 'Apoio a equipas', 'Decisões com mais clareza'],
      cta: 'Solicitar mentoria'
    },
    {
      icon: '<svg class="stage-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M8 54 L24 38" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="24" r="14" stroke="currentColor" stroke-width="2.5"/><path d="M40 14 L40 24 L48 28" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      title: 'Contencioso tributário',
      desc: 'Apoio em processos de execução fiscal, contencioso tributário e regularização de situações fiscais.',
      items: ['Apoio em execução fiscal', 'Contencioso tributário', 'Regularização de situações fiscais'],
      cta: 'Falar sobre contencioso tributário'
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

  /* ===== Busca do site — command palette (Ctrl+K ou /) ===== */
  const SEARCH_INDEX = [
    { t: 'Início — Gestão com método', d: 'Visão geral, trajectória e serviços', u: 'index.html', k: 'início home hero trajectória serviços' },
    { t: 'Diagnóstico', d: 'Avaliação da situação fiscal, contabilística e de gestão da empresa', u: 'oris.html', k: 'diagnóstico fiscal contabilístico gestão riscos prioridades' },
    { t: 'Consultoria fiscal', d: 'Otimização da carga fiscal e regularização de obrigações', u: 'oris.html', k: 'consultoria fiscal otimização carga fiscal obrigações' },
    { t: 'Consultoria contabilística', d: 'Organização da contabilidade, fecho de contas e indicadores', u: 'oris.html', k: 'consultoria contabilística contabilidade fecho contas indicadores' },
    { t: 'Mentoria', d: 'Acompanhamento de dirigentes e equipas para decisões mais claras', u: 'oris.html', k: 'mentoria liderança executivos equipas gestão' },
    { t: 'Formações', d: 'Cursos e formação técnica para profissionais e empresas', u: 'cursos.html', k: 'formações cursos formação in-company' },
    { t: 'Contencioso tributário', d: 'Apoio em execução fiscal e regularização de situações fiscais', u: 'oris.html', k: 'contencioso tributário execução fiscal regularização' },
    { t: 'Método de trabalho', d: 'Escuta, plano, execução e autonomia — em 4 etapas', u: 'oris.html', k: 'método processo etapas como funciona acompanhamento' },
    { t: 'Primeiro contacto — como funciona', d: 'Conversa sem compromisso, canais de contacto e próximos passos', u: 'contato.html', k: 'contacto conversa sem compromisso agendamento faq' },
    { t: 'Sobre mim', d: 'Ajudo empresas a transformar a fiscalidade e a contabilidade em ferramentas estratégicas de crescimento, proteção e vantagem competitiva.', u: 'sobre.html', k: 'sobre biografia trajétoria formação formador accounting tax oris talk c-level' },
    { t: 'Agendar uma conversa', d: 'WhatsApp e e-mail — direto e sem burocracia', u: 'contato.html', k: 'agendar conversa contacto whatsapp email e-mail reunião' },
    { t: 'Canais: LinkedIn, Instagram e Talk C-Level', d: 'Onde acompanhar meu conteúdo e bastidores', u: 'contato.html', k: 'linkedin instagram youtube redes sociais talk c-level seguir conteúdo' },
    { t: 'Insights — artigos e biblioteca', d: 'Artigos e notícias indisponíveis; sugestões de livros', u: 'insights.html', k: 'insights artigos notícias biblioteca livros' },
    { t: 'Artigo: O custo invisível da decisão tardia — indisponível', d: 'Indisponível no momento', u: 'insights.html', k: 'artigo indisponível decisão estratégia custo tardia' },
    { t: 'Artigo: O maior risco não é correr riscos — indisponível', d: 'Indisponível no momento', u: 'insights.html', k: 'artigo indisponível risco decisão inação' },
    { t: 'Artigo: Consultoria não é relatório — indisponível', d: 'Indisponível no momento', u: 'insights.html', k: 'artigo indisponível consultoria relatório método condução' },
    { t: 'Notícias', d: 'Notícias indisponíveis no momento', u: 'insights.html', k: 'notícias novidades indisponível' },
    { t: 'Biblioteca de livros', d: 'Sugestões de leitura', u: 'insights.html', k: 'livros biblioteca leitura bíblia kafka dostoiévski hugo camus pessoa pepetela manuel rui' },
    { t: 'Cursos — formação que muda a prática', d: 'Descubra a nossa oferta formativa em fiscalidade, gestão financeira e processo contabilístico', u: 'cursos.html', k: 'cursos formation fiscalidade empreendedores processo contabilístico gestão fiscal à sua medida' },
    { t: 'Curso: Fiscalidade para Empreendedores', d: '6 módulos, 4 sábados de Janeiro de 2027, das 09h00 às 12h00 — 75.000 Kz', u: 'cursos.html', k: 'curso fiscalidade empreendedores janeiro 2027 75.000 kz talatona inscrição' },
    { t: 'Curso: O processo contabilístico e o seu impacto na gestão fiscal', d: 'Sob consulta', u: 'cursos.html', k: 'curso processo contabilístico impacto gestão fiscal sob consulta inscrição' },
    { t: 'Formação à sua medida', d: 'Em função da sua necessidade, fale connosco', u: 'cursos.html', k: 'formação à sua medida personalizada in-company fale connosco' },
    { t: 'Talk C-Level — o podcast', d: 'Conversas com quem decide: impostos, gestão e bastidores do C-Level', u: 'podcast.html', k: 'podcast talk c-level episódios ouvir áudio entrevista' },
    { t: 'EP 01 — Liderança, Estratégia e Gestão', d: 'Com Alexandre Teixeira, da Easy People: o futuro dos negócios em Angola', u: 'podcast.html#episodios', k: 'episódio podcast alexandre teixeira easy people liderança estratégia gestão angola' },
    { t: 'Onde seguir o podcast', d: 'YouTube e Instagram do Talk C-Level', u: 'podcast.html', k: 'youtube instagram talk c-level podcast plataformas seguir ouvir' },
    { t: 'Ser convidado no Talk C-Level', d: 'Convidados de diferentes áreas com casos reais — entre em contacto', u: 'podcast.html', k: 'convidado podcast entrevista c-level caso real' }
  ];

  const searchOverlay = document.createElement('div');
  searchOverlay.className = 'search-overlay';
  searchOverlay.innerHTML = '<div class="search-panel" role="dialog" aria-label="Busca do site">'
    + '<div class="search-head"><span class="s-icon" aria-hidden="true">⌕</span>'
    + '<input class="search-input" id="searchInput" type="text" placeholder="Pesquisar serviços, Oris Finanças, páginas..." autocomplete="off" />'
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
    if (u === 'oris.html') return 'Oris Finanças';
    if (u === 'insights.html') return 'Insights';
    if (u === 'cursos.html') return 'Cursos';
    if (u.startsWith('podcast.html')) return 'Podcast';
    if (u.startsWith('artigo-')) return 'Insights';
    return 'Contacto';
  };

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

  const renderSearch = () => {
    const q = searchInput.value.trim().toLowerCase();
    searchMatches = q === ''
      ? SEARCH_INDEX.slice(0, 6)
      : SEARCH_INDEX.filter((item) => (item.t + ' ' + item.d + ' ' + item.k).toLowerCase().includes(q)).slice(0, 8);
    searchActive = 0;
    if (!searchMatches.length) {
      searchResults.innerHTML = '<p class="search-empty">Nada encontrado para "' + escapeHTML(searchInput.value.trim()) + '". Tente "diagnóstico", "Oris Finanças" ou "contacto".</p>';
      return;
    }
    searchResults.innerHTML = searchMatches.map((item, i) =>
      '<button class="search-item' + (i === 0 ? ' active' : '') + '" type="button" data-i="' + i + '">'
      + '<span class="si-title">' + escapeHTML(item.t) + '</span>'
      + '<span class="si-desc">' + escapeHTML(item.d) + '</span>'
      + '<span class="si-page">' + escapeHTML(pageLabel(item.u)) + '</span>'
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
