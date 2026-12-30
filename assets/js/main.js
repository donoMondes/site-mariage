/* Sarah & Donovan · 17.04.27 — motion & interactions */

/* ───── À personnaliser ───── */
const CONFIG = {
  // Date et heure de la cérémonie (heure de Paris)
  ceremony: '2027-04-17T15:00:00+02:00',
  // Lien de votre Google Form (bouton « Partager » → icône lien, ex. https://forms.gle/…).
  // Il est aussi écrit dans index.html (attribut href des boutons), qui sert si le JavaScript ne charge pas.
  rsvpUrl: 'https://forms.gle/VOTRE-FORMULAIRE',
};

(() => {
  const root = document.documentElement;
  const motionOK = root.classList.contains('motion') && window.gsap;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const isHome = !!$('.hero');

  if (window.gsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ═════════ Intro + hero ═════════ */
  const intro = $('.intro');
  const seenIntro = (() => { try { return sessionStorage.getItem('sd-intro'); } catch { return 1; } })();

  function heroTimeline() {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    const splits = $$('.hero .split').map(el => new SplitText(el, { type: 'chars' }));
    tl.from('.hero__kicker', { y: 18, opacity: 0, duration: 1 })
      .from(splits[0].chars, { yPercent: 115, rotate: 8, duration: 1.3, stagger: 0.05 }, '<0.1')
      .from('.hero__names .amp', { scale: 0.4, opacity: 0, duration: 1, ease: 'back.out(2)' }, '<0.35')
      .from(splits[1].chars, { yPercent: 115, rotate: 8, duration: 1.3, stagger: 0.045 }, '<0.1')
      .from('.hero__date .rule', { scaleX: 0, duration: 1.1, ease: 'power3.inOut' }, '<0.4')
      .from('.hero__date .reveal-up, .hero__txt .btn', { y: 20, opacity: 0, duration: 1, stagger: 0.12 }, '<')
      // L'invitation se pose sur la table…
      .from('.obj--pochette', { y: 220, rotation: 16, opacity: 0, duration: 1.6, ease: 'power4.out' }, 0.35)
      .from('.obj--ticket', { x: -180, y: 90, rotation: -22, opacity: 0, duration: 1.5, ease: 'power4.out' }, 0.6)
      .from('.hero__amar', { y: -80, opacity: 0, duration: 1.8, ease: 'power3.out' }, 0.2)
      // …puis le sceau tombe dessus
      .from('.obj--seal', { scale: 2.6, rotation: -70, opacity: 0, duration: 0.55, ease: 'power4.in' }, 1.35)
      .to('.obj--pochette, .obj--ticket', { y: '+=4', duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, '>-0.02')
      .from('.hero__scroll', { opacity: 0, duration: 1 }, '>');
    tl.add(() => sealShimmer(), '>-0.6');
    return tl;
  }

  function sealShimmer() {
    gsap.fromTo('.obj--seal', { backgroundPosition: '0% 0' },
      { backgroundPosition: '100% 0', duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true, repeatDelay: 1.2 });
  }

  function startHero() {
    if (!motionOK) return;
    gsap.set('.hero .reveal-up', { opacity: 1 });
    heroTimeline();
  }

  if (isHome && intro && !seenIntro) {
    // L'invitation reste fermée jusqu'à ce que l'invité brise le sceau (clic, toucher, Entrée ou Espace)
    const seal = $('.intro__seal');
    const others = $$('body > *').filter(el => el !== intro && el.tagName !== 'SCRIPT');
    document.body.style.overflow = 'hidden';
    others.forEach(el => (el.inert = true));
    seal.focus({ preventScroll: true });
    if (motionOK) {
      gsap.timeline()
        .from(seal, { scale: 0.9, rotation: -60, opacity: 0, duration: 0.8, ease: 'back.out(1.6)' })
        .from('.intro__hint', { y: 14, opacity: 0, duration: 0.6, ease: 'expo.out' }, '-=0.4')
        .to(seal, { backgroundPosition: '100% 0', duration: 1, ease: 'sine.inOut' }, '-=0.5')
        .from('.intro__cta', { y: 8, opacity: 0, duration: 0.5, ease: 'expo.out' }, '-=0.6');
    }
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      const finish = () => {
        others.forEach(el => (el.inert = false));
        document.body.style.overflow = '';
        intro.remove();
        try { sessionStorage.setItem('sd-intro', 1); } catch {}
      };
      if (!motionOK) { finish(); return; }
      gsap.killTweensOf([seal, '.intro__hint', '.intro__cta']);
      gsap.timeline()
        .to(seal, { scale: 0.92, duration: 0.12, ease: 'power2.out' })
        .to(['.intro__hint', '.intro__cta'], { opacity: 0, duration: 0.25 }, '<')
        .to(seal, { scale: 14, opacity: 0, duration: 0.8, ease: 'expo.in' })
        .to(intro, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.4')
        .add(() => { document.body.style.overflow = ''; startHero(); }, '-=0.5')
        .add(finish);
    };
    intro.addEventListener('click', open);   // le sceau est un bouton : Entrée et Espace passent aussi par ici
  } else {
    intro && intro.remove();
    if (isHome) startHero();
  }

  /* ═════════ Scroll motion ═════════ */
  if (motionOK) {
    const mm = gsap.matchMedia();

    if (isHome) {
    // Parallaxe du hero : chaque objet à sa propre profondeur
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
      .to('.obj--pochette', { yPercent: -18, ease: 'none' }, 0)
      .to('.obj--ticket', { yPercent: -40, rotation: -4, ease: 'none' }, 0)
      .to('.obj--seal', { yPercent: -120, rotation: 50, ease: 'none' }, 0)
      .to('.hero__amar', { y: 90, ease: 'none' }, 0);

    // Inclinaison 3D qui suit la souris (ordinateur uniquement)
    mm.add('(hover: hover) and (pointer: fine)', () => {
      const tilt = $('.tilt');
      const rx = gsap.quickTo(tilt, 'rotationX', { duration: 1.2, ease: 'power3' });
      const ry = gsap.quickTo(tilt, 'rotationY', { duration: 1.2, ease: 'power3' });
      const onMove = e => {
        const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
        ry(x * 14); rx(-y * 10);
      };
      addEventListener('pointermove', onMove);
      return () => removeEventListener('pointermove', onMove);
    });
    }

    // Bandeau : défile en continu, accélère avec le scroll (le groove)
    const track = $('.band__track');
    if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
    let boost = gsap.to({}, {});
    ScrollTrigger.create({
      onUpdate(self) {
        const v = gsap.utils.clamp(-6, 6, self.getVelocity() / 250);
        boost.kill();
        loop.timeScale(1 + Math.abs(v));
        boost = gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out' });
      },
    });
    }

    // Titres de section : les mots montent depuis un masque
    $$('.title-split').forEach(el => {
      SplitText.create(el, {
        type: 'words,lines', mask: 'lines', autoSplit: true,
        onSplit: s => gsap.from(s.words, {
          yPercent: 110, duration: 1.1, stagger: 0.06, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        }),
      });
    });

    // Petits textes
    ScrollTrigger.batch('main .reveal-up:not(.hero .reveal-up):not(.page-hero .reveal-up)', {
      start: 'top 90%', once: true,
      onEnter: els => gsap.fromTo(els, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1, ease: 'expo.out' }),
    });

    if (isHome) {
    // Compte à rebours : les chiffres défilent jusqu'à la bonne valeur
    ScrollTrigger.create({ trigger: '.count', start: 'top 80%', once: true, onEnter: () => countdown(true) });

    // Le billet s'imprime, puis le talon se détache en scrollant
    const billet = gsap.timeline({ scrollTrigger: { trigger: '.billet', start: 'top 78%', once: true } });
    billet.from('.billet', { clipPath: 'inset(0 0 100% 0)', duration: 1.4, ease: 'expo.inOut' })
      .from('.billet__kicker', { y: 16, opacity: 0, duration: 0.8, ease: 'expo.out' }, '-=0.5')
      .fromTo('.billet__rows li', { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, stagger: 0.12, ease: 'expo.out' }, '<0.1')
      .from('.billet__perf', { opacity: 0, duration: 0.6 }, '<')
      .from('.billet__perf i', { scale: 0, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, '<')
      .from('.billet__stub > *', { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'expo.out' }, '<0.2');

    mm.add({ desk: '(min-width: 760px)', mob: '(max-width: 759px)' }, ctx => {
      const { desk } = ctx.conditions;
      gsap.to('.billet__stub', {
        rotation: desk ? 5 : -2.5, x: desk ? 14 : 0, y: desk ? 0 : 10, ease: 'none',
        scrollTrigger: { trigger: '.billet', start: 'center 60%', end: 'bottom top', scrub: 1 },
      });
    });
    gsap.to('.billet__cosmos', { rotation: 60, ease: 'none', scrollTrigger: { trigger: '.billet', scrub: 1 } });

    // Cartes infos
    ScrollTrigger.batch('.card', {
      start: 'top 88%', once: true,
      onEnter: els => gsap.fromTo(els, { y: 60, opacity: 0, rotationX: -12, transformPerspective: 800 },
        { y: 0, opacity: 1, rotationX: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', clearProps: 'transform' }),
    });

    // L'enveloppe arrive, puis le rabat se soulève légèrement pour inviter au clic
    gsap.timeline({ scrollTrigger: { trigger: '.rsvp__card', start: 'top 80%', once: true } })
      .from('.rsvp__card .env', { y: 120, rotation: -6, opacity: 0, duration: 1.4, ease: 'expo.out' })
      .from('.rsvp__card .env__seal', { scale: 2.4, rotation: -60, opacity: 0, duration: 0.5, ease: 'power4.in' }, '-=0.5')
      .from('.rsvp__card .btn, .rsvp__note', { y: 20, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'expo.out' }, '-=0.2')
      .add(() => gsap.to('.rsvp__card .env__flap', { rotationX: 12, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1, repeatDelay: 1.6 }));
    }

    // ─── Profondeur au scroll (parallaxe) ───
    // Trois plans : le décor lointain descend (il semble plus loin), le contenu reste,
    // les objets proches remontent plus vite. transform uniquement, piloté par le scroll : rien ne tourne seul.
    const depth = (targets, from, to, trigger, scrub = 0.6) => $$(targets).length && gsap.fromTo(targets, { yPercent: from }, { yPercent: to, ease: 'none',
      scrollTrigger: { trigger: trigger || targets, start: 'top bottom', end: 'bottom top', scrub } });
    if (isHome) {
      depth('.depth--amar', -12, 18, '.infos');          // lointain
      depth('.depth--mots', -8, 14, '.faq');             // lointain
      depth('.rsvp__card .env', 14, -14, '.rsvp');       // proche
    }

    // ─── Profondeur de champ ───
    // Chaque bloc monte du fond, flou et un peu plus petit, devient net au centre de l'écran,
    // puis s'enfonce (recul, léger flou) en sortant par le haut. Piloté par le scroll, transform + opacity + filter.
    // Flou plafonné (Emil Kowalski : blur < 20 px) et supprimé sur téléphone, où il coûte trop cher.
    mm.add({ wide: '(min-width: 760px) and (hover: hover)', small: '(max-width: 759px), (hover: none)' }, ctx => {
      const blur = ctx.conditions.wide ? 6 : 0;
      root.style.setProperty('--dof-max', blur + 'px');
      const f = px => (blur ? `blur(${px}px)` : 'blur(0px)');
      const dof = (sel, { enter = true, exit = true, rise = 60, sink = 30 } = {}) => $$(sel).forEach(el => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
        if (enter) tl.fromTo(el, { y: rise, scale: 0.94, opacity: 0.35, filter: f(blur) },
                                 { y: 0, scale: 1, opacity: 1, filter: f(0), duration: 0.32, ease: 'power2.out' });
        tl.to({}, { duration: enter ? 0.38 : 0.7 });                        // net : au point
        if (exit) tl.to(el, { y: -sink, scale: 0.97, opacity: 0.55, filter: f(blur * 0.6), duration: 0.3, ease: 'none' });
      });
      // Accueil : « Sarah & Donovan » reste parfaitement net tant qu'on est en haut de page,
      // puis s'enfonce seulement une fois le premier tiers de l'écran défilé (scrub court, sans traîne).
      if ($('.hero__txt')) {
        gsap.set('.hero__txt', { filter: f(0) });
        gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.2 } })
          .to({}, { duration: 0.3 })
          .to('.hero__txt', { y: 50, scale: 0.96, opacity: 0.3, filter: f(blur * 0.7), duration: 0.7, ease: 'none' });
      }
      dof('.count__grid', { rise: 50 });
      dof('.billet', { rise: 80, sink: 40 });
      dof('.sec-head');
      dof('.cards', { rise: 70 });
      dof('.faq__list');
      dof('.rsvp__intro', { rise: 50 });
      dof('.rsvp__card', { rise: 90, sink: 40 });
      dof('.foot__names', { exit: false, rise: 40 });
      // Les lieux
      dof('.stop__body', { rise: 50 });
      dof('.stop__media', { rise: 90, sink: 40 });
      dof('.between', { rise: 40 });
      dof('.lieux-cta', { exit: false });
      if ($('.page-hero')) gsap.to('.page-hero', { y: 40, scale: 0.97, opacity: 0.3, filter: f(blur * 0.7), ease: 'none',
        scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
      return () => root.style.removeProperty('--dof-max');
    });

    if ($('.lieux')) lieuxMotion();

    // Pied de page
    const foot = SplitText.create('.foot__names', { type: 'words,chars' });
    gsap.from(foot.chars, { yPercent: 60, opacity: 0, duration: 1.2, stagger: 0.03, ease: 'expo.out',
      scrollTrigger: { trigger: '.foot', start: 'top 75%', once: true } });
    gsap.to('.foot__cosmos', { rotation: 90, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });

    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
    addEventListener('load', () => ScrollTrigger.refresh());
  } else if (isHome) {
    countdown(false);
  }

  /* ═════════ Page « Les lieux » ═════════ */
  function lieuxMotion() {
    // En-tête : le texte et le petit itinéraire apparaissent
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo('.page-hero .reveal-up', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.12 }, 0.2)
      .from('.page-hero__amar', { y: -70, opacity: 0, duration: 1.8, ease: 'power3.out' }, 0)
      .from('.trip__dash', { scaleX: 0, duration: 1.2, ease: 'power3.inOut' }, 0.6);

    // L'amarante de l'en-tête recule quand on descend (plan lointain)
    gsap.to('.page-hero__amar', { yPercent: 25, ease: 'none', scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

    // Le fil doré se trace au fil du scroll, de l'église au château
    gsap.fromTo('.route__fill', { scaleY: 0 }, { scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.lieux', start: 'top 60%', end: 'bottom 70%', scrub: 0.6 } });

    $$('.stop').forEach(stop => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: stop, start: 'top 75%', once: true } });
      tl.from($('.stop__num', stop), { scale: 2.4, rotation: -70, opacity: 0, duration: 0.55, ease: 'power4.in' })
        .fromTo($$('.stop__body > *', stop), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out' }, '-=0.1')
        .from($('.map', stop), { clipPath: 'inset(0 0 100% 0)', duration: 1.4, ease: 'expo.inOut' }, '<0.1')
        .from($('.map__tag', stop), { y: -16, opacity: 0, duration: 0.8, ease: 'back.out(2)' }, '-=0.3');
      // la photo est posée sur le plan, comme un tirage
      const photo = $('.photo', stop);
      if (photo) tl.fromTo(photo, { y: -60, rotation: stop.classList.contains('stop--alt') ? 14 : -14, opacity: 0 },
        { y: 0, rotation: 0, opacity: 1, duration: 1.1, ease: 'expo.out' }, '-=0.6');
      gsap.to($('.map', stop), { yPercent: -6, ease: 'none', scrollTrigger: { trigger: stop, scrub: 1 } });
      if (photo) gsap.fromTo(photo, { yPercent: 18 }, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: stop, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      gsap.fromTo($('.stop__num', stop), { yPercent: -30 }, { yPercent: 30, ease: 'none', scrollTrigger: { trigger: stop, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });

    gsap.from('.between > *', { y: 20, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: '.between', start: 'top 85%', once: true } });
  }

  /* ═════════ Compte à rebours ═════════ */
  function parts() {
    const ms = Math.max(0, new Date(CONFIG.ceremony) - Date.now());
    return { d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60 };
  }
  function paint(p) {
    $$('.count__n').forEach(el => {
      const u = el.dataset.unit;
      el.textContent = String(p[u]).padStart(u === 'd' ? 3 : 2, '0');
    });
    $('.count__grid').setAttribute('aria-label', `Plus que ${p.d} jours, ${p.h} heures et ${p.m} minutes`);
  }
  function countdown(animated) {
    const target = parts();
    if (animated) {
      const o = { d: 0, h: 0, m: 0 };
      gsap.to(o, { d: target.d, h: target.h, m: target.m, duration: 2.2, ease: 'expo.out', snap: { d: 1, h: 1, m: 1 }, onUpdate: () => paint(o) });
    } else paint(target);
    setInterval(() => paint(parts()), 30000);
  }

  /* ═════════ Barre du haut ═════════ */
  const top = $('.top');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    top.classList.toggle('is-solid', y > 30);
    if (!document.body.classList.contains('menu-open')) top.classList.toggle('is-hidden', y > 400 && y > lastY);
    lastY = y;
  }, { passive: true });

  /* ═════════ Menu mobile ═════════ */
  const burger = $('.top__burger'), menu = $('#menu');
  let menuTl;
  function openMenu() {
    menu.hidden = false;
    document.body.classList.add('menu-open');
    document.body.style.overflow = 'hidden';
    burger.setAttribute('aria-expanded', 'true');
    if (motionOK) {
      menuTl = gsap.timeline()
        .fromTo(menu, { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: 0.9, ease: 'expo.inOut' })
        .from('.menu__links a', { yPercent: 60, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'expo.out' }, '-=0.45')
        .from('.menu__amar', { y: -40, opacity: 0, duration: 1, ease: 'expo.out' }, '<')
        .from('.menu__foot', { opacity: 0, duration: 0.6 }, '<0.2');
    }
    $('.menu__links a').focus();
  }
  function closeMenu() {
    const done = () => { menu.hidden = true; document.body.classList.remove('menu-open'); document.body.style.overflow = ''; };
    burger.setAttribute('aria-expanded', 'false');
    if (motionOK) gsap.to(menu, { clipPath: 'circle(0% at 100% 0%)', duration: 0.6, ease: 'expo.in', onComplete: done });
    else done();
  }
  burger.addEventListener('click', () => (burger.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu()));
  $$('.menu__links a').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); burger.focus(); } });

  /* ═════════ Bouton « Répondre » collant (mobile) ═════════ */
  const cta = $('.sticky-cta');
  const heroEl = $('.hero') || $('.page-hero'), rsvpEl = $('#rsvp');
  const io = new IntersectionObserver(() => {
    const heroGone = heroEl.getBoundingClientRect().bottom < 0;
    const r = rsvpEl ? rsvpEl.getBoundingClientRect() : { top: 1e9, bottom: -1 };
    const rsvpOn = r.top < innerHeight && r.bottom > 0;
    cta.classList.toggle('is-on', heroGone && !rsvpOn);
  }, { threshold: [0, 0.01] });
  io.observe(heroEl); rsvpEl && io.observe(rsvpEl);
  addEventListener('scroll', () => {
    const heroGone = heroEl.getBoundingClientRect().bottom < 0;
    const r = rsvpEl ? rsvpEl.getBoundingClientRect() : { top: 1e9, bottom: -1 };
    cta.classList.toggle('is-on', heroGone && !(r.top < innerHeight && r.bottom > 0));
  }, { passive: true });

  /* ═════════ Plans Google Maps : chargés une fois à leur taille finale ═════════ */
  const maps = $$('.map iframe[data-src]');
  if (maps.length) {
    const load = f => { if (!f.src) requestAnimationFrame(() => { f.src = f.dataset.src; }); };
    const mio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { load(en.target); mio.unobserve(en.target); }
    }), { rootMargin: '300px 0px' });
    maps.forEach(f => mio.observe(f));
    // Si la largeur change (rotation du téléphone, fenêtre redimensionnée), on recharge le plan à la bonne taille
    let lastW = innerWidth, t;
    addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (Math.abs(innerWidth - lastW) < 40) return;
        lastW = innerWidth;
        maps.forEach(f => { if (f.src) { f.src = 'about:blank'; requestAnimationFrame(() => { f.src = f.dataset.src; }); } });
      }, 400);
    });
  }

  /* ═════════ Copier une adresse ═════════ */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const label = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Adresse copiée'; }
    catch { b.textContent = 'Copie impossible'; }
    setTimeout(() => (b.textContent = label), 2000);
  }));

  /* ═════════ FAQ : ouverture animée ═════════ */
  $$('.faq details').forEach(d => {
    const sum = $('summary', d), body = $('.faq__a', d);
    sum.addEventListener('click', e => {
      if (!motionOK) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, opacity: 0, duration: 0.5, ease: 'expo.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'all' }); } });
      } else {
        d.open = true;
        gsap.from(body, { height: 0, opacity: 0, duration: 0.7, ease: 'expo.out', clearProps: 'all' });
      }
    });
  });

  /* ═════════ Répondre : la lettre s'ouvre, puis direction le Google Form ═════════ */
  const lo = $('.letter-open');
  $$('.js-rsvp').forEach(a => { a.href = CONFIG.rsvpUrl; });
  $('.lo__fallback').href = CONFIG.rsvpUrl;

  function go() {
    // En plein écran (GitHub Pages) on reste dans le même onglet ; dans un cadre, on tente la fenêtre parente.
    try { (window.top || window).location.href = CONFIG.rsvpUrl; } catch { location.href = CONFIG.rsvpUrl; }
  }

  $$('.js-rsvp').forEach(a => a.addEventListener('click', e => {
    if (!motionOK) return; // lien normal : le formulaire s'ouvre directement
    e.preventDefault();
    openLetter();
  }));

  function openLetter() {
    lo.hidden = false;
    document.body.style.overflow = 'hidden';
    cta.classList.remove('is-on');
    const env = $('.env--big', lo), flap = $('.env__flap', env), seal = $('.env__seal', env), letter = $('.env__letter', env);
    gsap.set([env, flap, seal, letter, '.lo__msg', '.lo__fallback'], { clearProps: 'all' });
    gsap.set('.lo__fallback', { opacity: 0 });
    const wipe = document.createElement('div'); wipe.className = 'lo__wipe'; document.body.appendChild(wipe);
    gsap.set(wipe, { clipPath: 'circle(0% at 50% 50%)' });

    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(lo, { opacity: 0, duration: 0.5, ease: 'power2.out' })
      .from(env, { y: 200, rotation: 8, scale: 0.8, duration: 1.1 }, 0)
      .from('.lo__msg', { y: 16, opacity: 0, duration: 0.8 }, 0.3)
      // le sceau saute
      .to(seal, { y: -40, rotation: 120, scale: 1.25, duration: 0.35, ease: 'power2.out' }, 0.9)
      .to(seal, { y: 120, rotation: 220, scale: 0.6, opacity: 0, duration: 0.45, ease: 'power2.in' }, '>')
      // le rabat s'ouvre et passe derrière la lettre
      .to(flap, { rotationX: 180, duration: 0.8, ease: 'power3.inOut' }, 1.05)
      .set(flap, { zIndex: 1 }, 1.45)
      // la lettre glisse hors de la poche de l'enveloppe
      .to(letter, { yPercent: -78, duration: 0.9, ease: 'power3.out' }, 1.5)
      .set(letter, { zIndex: 6 }, 2.35)
      .to(env, { y: 40, duration: 0.9, ease: 'power3.out' }, 1.5)
      // la lettre vient vers nous et remplit l'écran
      .to(letter, { scale: 1.25, duration: 0.6, ease: 'power2.inOut' }, 2.35)
      .to(wipe, { clipPath: 'circle(150% at 50% 45%)', duration: 0.8, ease: 'expo.inOut' }, 2.6)
      .add(go, 3.35)
      // si la redirection n'a pas eu lieu (navigateur qui bloque), on propose le lien
      .add(() => { wipe.remove(); gsap.to('.lo__fallback', { opacity: 1, duration: 0.5 }); $('.lo__msg').textContent = 'Votre carton-réponse est prêt.'; }, 4.6);
  }

  // Retour arrière depuis le formulaire : on referme proprement
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    lo.hidden = true; document.body.style.overflow = '';
    $$('.lo__wipe').forEach(w => w.remove());
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !lo.hidden) { lo.hidden = true; document.body.style.overflow = ''; $$('.lo__wipe').forEach(w => w.remove()); }
  });
})();
