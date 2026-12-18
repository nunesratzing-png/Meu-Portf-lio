document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const interactive = finePointer && !reduceMotion;
  const justNav = sessionStorage.getItem('nav') === '1';

  const preloader = document.getElementById('preloader');
  const preCount = document.getElementById('preCount');
  const preBar = document.getElementById('preBar');
  if (preloader && !justNav && !reduceMotion) {
    document.body.style.overflow = 'hidden';
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      preCount.textContent = Math.round(eased * 100);
      if (preBar) preBar.style.setProperty('--p', eased);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        preloader.classList.add('done');
        document.body.classList.add('loaded');
        document.body.style.overflow = '';
        setTimeout(() => preloader.remove(), 1000);
      }
    };
    requestAnimationFrame(step);
  } else {
    if (preloader) preloader.remove();
    document.body.classList.add('loaded');
  }

  const transition = document.getElementById('transition');
  if (transition && justNav) {
    sessionStorage.removeItem('nav');
    transition.classList.add('instant', 'cover');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      transition.classList.remove('instant');
      transition.classList.add('reveal');
      setTimeout(() => transition.remove(), 950);
    }));
  } else if (transition && !preloader) {
    transition.remove();
  }

  let lenis = null;
  if (interactive && window.Lenis) {
    document.documentElement.style.scrollBehavior = 'auto';
    lenis = new Lenis({ duration: 1.15 });
    const raf = (t) => {
      lenis.raf(t);
      updateWords();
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
        lenis.scrollTo(el, { offset: -90 });
      });
    });
  }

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

  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');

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

  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        reveal.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  const counters = document.querySelectorAll('[data-count]');
  const animate = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const duration = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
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
  counters.forEach((el) => counterObserver.observe(el));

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

  if (interactive) {
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.append(dot, ring);
    document.documentElement.classList.add('cursor-on');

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

    const hoverSelector = 'a, button, summary, input, textarea, .card, .stat, .chan, .value, .step';
    document.addEventListener('mouseover', (e) => {
      ring.classList.toggle('grow', !!e.target.closest(hoverSelector));
    });

    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.3;
        btn.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  if (finePointer) {
    document.querySelectorAll('.card, .stat, .chan, .value').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        el.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });
  }

  const heroVideo = document.getElementById('heroVideo');
  const videoToggle = document.getElementById('videoToggle');
  if (heroVideo) {
    const fail = () => {
      const media = heroVideo.closest('.hero-media');
      if (media) media.classList.add('fallback');
      if (videoToggle) videoToggle.style.display = 'none';
    };
    heroVideo.addEventListener('error', fail);
    if (heroVideo.error) fail();
    if (reduceMotion) {
      heroVideo.pause();
      heroVideo.removeAttribute('autoplay');
    }
    if (videoToggle) {
      videoToggle.addEventListener('click', () => {
        if (heroVideo.paused) {
          heroVideo.play();
          videoToggle.textContent = '❚❚';
          videoToggle.setAttribute('aria-pressed', 'true');
          videoToggle.setAttribute('aria-label', 'Pausar vídeo de fundo');
        } else {
          heroVideo.pause();
          videoToggle.textContent = '▶';
          videoToggle.setAttribute('aria-pressed', 'false');
          videoToggle.setAttribute('aria-label', 'Reproduzir vídeo de fundo');
        }
      });
    }
  }

  const drawer = document.getElementById('drawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  const drawerClose = document.getElementById('drawerClose');
  const drawerForm = document.getElementById('drawerForm');
  const openDrawer = () => {
    drawer.classList.add('open');
    drawerOverlay.classList.add('on');
    drawer.setAttribute('aria-hidden', 'false');
  };
  const closeDrawer = () => {
    drawer.classList.remove('open');
    drawerOverlay.classList.remove('on');
    drawer.setAttribute('aria-hidden', 'true');
  };
  document.querySelectorAll('.nav-cta').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openDrawer();
    });
  });
  drawerClose.addEventListener('click', closeDrawer);
  drawerOverlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });
  drawerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(drawerForm);
    const msg = 'Olá! Meu nome é ' + (data.get('nome') || '') + '. '
      + (data.get('msg') || 'Gostaria de agendar uma conversa.')
      + ' (E-mail: ' + (data.get('email') || '') + ')';
    window.open('https://wa.me/5511999999999?text=' + encodeURIComponent(msg), '_blank');
    drawerForm.reset();
    closeDrawer();
  });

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

  const reel = document.getElementById('reel');
  if (reel) {
    const fail = () => reel.closest('.video-frame').classList.add('no-video');
    reel.addEventListener('error', fail);
    if (reel.error) fail();
  }

  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || link.classList.contains('nav-cta')) return;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (transition) {
        transition.classList.add('cover');
        sessionStorage.setItem('nav', '1');
        setTimeout(() => { window.location.href = href; }, 650);
      } else {
        document.body.classList.add('leaving');
        setTimeout(() => { window.location.href = href; }, 420);
      }
    });
  });
});
