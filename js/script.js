document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.curtain').forEach((c) => c.remove());

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const preloader = document.getElementById('preloader');
  const preCount = document.getElementById('preCount');
  const preBar = document.getElementById('preBar');
  if (preloader) {
    if (reduceMotion) {
      preloader.remove();
      document.body.classList.add('loaded');
    } else {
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
    }
  } else {
    document.body.classList.add('loaded');
  }

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !reduceMotion) {
    document.documentElement.style.scrollBehavior = 'auto';
    let target = window.scrollY;
    let current = target;
    let raf = null;

    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const loop = () => {
      current += (target - current) * 0.095;
      if (Math.abs(target - current) < 0.5) {
        current = target;
        window.scrollTo(0, current);
        raf = null;
        return;
      }
      window.scrollTo(0, current);
      raf = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (raf === null) raf = requestAnimationFrame(loop);
    };

    window.addEventListener('scroll', () => {
      if (raf === null) current = target = window.scrollY;
    }, { passive: true });

    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      target = Math.min(Math.max(target + delta, 0), maxScroll());
      startLoop();
    }, { passive: false });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (id.length < 2) return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        target = el.getBoundingClientRect().top + window.scrollY - 90;
        startLoop();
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
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { window.location.href = href; }, 420);
    });
  });
});
