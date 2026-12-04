/* ==========================================================================
   TRAP CULTURE
   1. Navegação (menu mobile, estado ao rolar, link ativo)
   2. Carrossel (scroll-snap + botões + contador)
   3. Fotos ausentes
   4. Animações GSAP (opcional: o site funciona sem elas)
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Navegação ---------- */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('menu');
  var mobileQuery = window.matchMedia('(max-width: 767.98px)');

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    var onBreakpoint = function () { if (!mobileQuery.matches) setMenu(false); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onBreakpoint);
    else mobileQuery.addListener(onBreakpoint);

  }

  function onScrollNav() {
    if (nav) nav.classList.toggle('is-solid', window.scrollY > 24);
  }
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  // Marca no menu a seção que está na tela.
  var sections = ['artistas', 'shows']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = document.querySelector('.nav__links a[href="#' + entry.target.id + '"]');
        if (link) {
          if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 2. Carrossel ---------- */
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function initCarousel(el) {
    var track = el.querySelector('.carousel__track');
    var slides = Array.prototype.slice.call(el.querySelectorAll('.slide'));
    var prev = el.querySelector('[data-prev]');
    var next = el.querySelector('[data-next]');
    var current = el.querySelector('[data-current]');
    var bar = el.querySelector('.carousel__progress span');
    if (!track || !slides.length) return;

    var index = 0;
    var ticking = false;
    var behavior = function () { return reduceMotion.matches ? 'auto' : 'smooth'; };

    function startOffset() {
      return parseFloat(getComputedStyle(track).paddingLeft) || 0;
    }

    function measure() {
      var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      if (atEnd) return slides.length - 1;
      var base = track.scrollLeft + startOffset();
      var best = 0;
      var bestDist = Infinity;
      slides.forEach(function (s, i) {
        var d = Math.abs(s.offsetLeft - base);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }

    function render() {
      ticking = false;
      index = measure();
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === index); });
      if (current) current.textContent = pad2(index + 1);
      if (bar) bar.style.transform = 'scaleX(' + (index + 1) / slides.length + ')';
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    }

    // Passo relativo: no desktop vários slides compartilham o ponto final de rolagem,
    // então ir "para o slide N" travava o botão anterior no fim.
    function step(dir) {
      var w = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
      track.scrollBy({ left: dir * w, behavior: behavior() });
    }
    function edge(end) {
      track.scrollTo({ left: end ? track.scrollWidth : 0, behavior: behavior() });
    }

    track.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(render); }
    }, { passive: true });
    window.addEventListener('resize', function () { requestAnimationFrame(render); });

    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });

    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); edge(false); }
      else if (e.key === 'End') { e.preventDefault(); edge(true); }
    });

    el.classList.add('is-ready');
    render();
  }

  document.querySelectorAll('[data-carousel]').forEach(initCarousel);

  /* ---------- 3. Fotos ausentes ---------- */
  function markMissing(img) {
    var holder = img.closest('.slide');
    if (holder) holder.classList.add('is-missing');
    else img.style.display = 'none'; // foto de capa opcional
  }
  document.querySelectorAll('.slide img, .hero__img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    else img.addEventListener('error', function () { markMissing(img); }, { once: true });
  });

  /* ---------- 4. GSAP ---------- */
  function revealNow() { root.classList.remove('js'); }

  if (!window.gsap || reduceMotion.matches || !root.classList.contains('js')) {
    revealNow();
    return;
  }

  var gsap = window.gsap;
  var hasScrollTrigger = !!window.ScrollTrigger;
  if (hasScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
    // Evita saltos quando a barra de endereço do celular aparece/some.
    window.ScrollTrigger.config({ ignoreMobileResize: true });
  }

  // Um único momento orquestrado: o título sobe de dentro da máscara, o resto acompanha.
  var lines = gsap.utils.toArray('.hero__line > span');
  var foot = document.querySelector('.hero__foot');

  var animated = lines.concat([foot, nav]);
  gsap.set(animated, { opacity: 1 }); // a classe .js já escondia; o GSAP assume o controle
  var intro = gsap.timeline({
    defaults: { ease: 'power4.out' },
    onComplete: function () {
      revealNow();
      gsap.set(animated, { clearProps: 'all' });
    }
  });
  intro
    .from('.hero__bg', { scale: 1.08, duration: 1.8, ease: 'power3.out', clearProps: 'scale' }, 0)
    .from(nav, { opacity: 0, duration: 0.7, ease: 'power2.out' }, 0)
    .addLabel('titulo', 0.1)
    .from(lines, { yPercent: 105, duration: 1, stagger: 0.1 }, 'titulo')
    .from(foot, { opacity: 0, y: 16, duration: 0.7, ease: 'power2.out' }, 'titulo+=0.55');

  // Parallax só onde há espaço e mouse; no celular o scroll fica nativo e leve.
  if (hasScrollTrigger) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)', function () {
      gsap.to('.hero__bg', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    // Fontes e fotos mudam a altura da página: recalcula uma vez quando tudo carregar.
    var refresh = function () { window.ScrollTrigger.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh, { once: true });
  }
})();
