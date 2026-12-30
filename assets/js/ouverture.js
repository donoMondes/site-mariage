/* Ouverture : le faire-part à deux volets.
   Attend l'invité ; un deuxième toucher passe à la fin. Une seule fois par visite. */
(() => {
  const gate = document.querySelector('.gate');
  if (!gate) return;
  const $ = s => gate.querySelector(s);
  const motionOK = document.documentElement.classList.contains('motion') && window.gsap;
  const seal = $('.gate__seal'), wax = $('.gate__wax'), R = $('.door--r');
  const others = [...document.body.children].filter(el => el !== gate && el.tagName !== 'SCRIPT');

  document.body.style.overflow = 'hidden';
  others.forEach(el => (el.inert = true));
  gate.focus({ preventScroll: true });              // au clavier : Entrée ou Espace ouvre directement
  // L'accueil est déjà en place derrière les volets : ce sont eux qui le dévoilent
  if (motionOK) gsap.set('.hero .reveal-up', { opacity: 1 });

  const finish = () => {
    others.forEach(el => (el.inert = false));
    document.body.style.overflow = '';
    gate.remove();
    document.documentElement.classList.add('ouvert');
    window.ScrollTrigger && ScrollTrigger.refresh();
  };

  // L'ombre portée suit le bord des volets (même projection que la perspective CSS)
  const drops = gate.querySelectorAll('.gate__drop');
  const follow = () => {
    const P = parseFloat(getComputedStyle(gate).perspective), half = innerWidth / 2;
    const a = gsap.getProperty(R, 'rotationY') * Math.PI / 180;
    const x = half * (1 - Math.cos(a)) * P / (P - half * Math.sin(a));
    gsap.set(drops[0], { x: -x }); gsap.set(drops[1], { x });
  };

  let tl = null, leaving = false;
  gate.addEventListener('keydown', e => {
    if (e.target === gate && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gate.click(); }
  });
  gate.addEventListener('click', () => {
    if (leaving) { tl && tl.progress(1); return; }
    leaving = true;
    try { sessionStorage.setItem('sd-ouvert', 1); } catch {}
    dispatchEvent(new Event('sd:ouverture'));        // la musique démarre ici, dans le geste de l'invité
    seal.style.outline = 'none';
    if (!motionOK) {                                 // moins d'animations : simple fondu
      gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease' }).onfinish = finish;
      return;
    }
    const TURN = 2.5, at = 0.16;
    const turn = { duration: TURN, ease: 'power2.inOut' };
    tl = gsap.timeline({ onComplete: finish })
      .to(wax, { scale: 0.96, duration: 0.14, ease: 'power2.out' }, 0)
      .to(wax, { scale: 1, duration: 0.4, ease: 'power2.out' }, at)
      .to('.gate__cta, .gate .son', { opacity: 0, duration: 0.25, ease: 'power2.out' }, 0)
      // les volets pivotent vers l'invité ; le cachet tourne avec le volet droit, sur le même axe
      .to('.door--l', { rotationY: -88, ...turn }, at)      // face et tranche tournent ensemble
      .to(['.door--r', seal], { rotationY: 88, ...turn, onUpdate: follow }, at)
      .to(drops, { opacity: 1, duration: 0.5, ease: 'power2.out' }, at + 0.2)
      .to(drops, { opacity: 0, duration: TURN * 0.35, ease: 'sine.inOut' }, at + TURN * 0.5)
      .to('.gate__face--turn', { opacity: 1, duration: TURN * 0.42, ease: 'sine.inOut' }, at + TURN * 0.12)   // la lumière glisse sur la cire
      .to('.door--l .door__cast', { opacity: 0, duration: 0.5, ease: 'power2.out' }, at)
      .to('.door__turn', { opacity: 1, duration: TURN * 0.6, ease: 'sine.inOut' }, at)
      // la page sort de l'ombre et les objets du faire-part remontent vers nous
      .to('.gate__shade', { opacity: 0, duration: TURN * 0.8, ease: 'sine.inOut' }, at + TURN * 0.2)
      .from('.hero__obj', { y: 46, scale: 0.92, duration: TURN * 0.85, ease: 'power3.out' }, at + TURN * 0.25)
      .from('.obj--vinyle', { x: 120, duration: 1.5, ease: 'power3.out' }, at + TURN * 0.42)   // le disque glisse hors de la pochette
      .from('.hero__names, .hero__kicker, .hero__date', { y: 22, duration: TURN * 0.7, ease: 'power3.out', stagger: 0.06 }, at + TURN * 0.3);
  });
})();

/* Les fleurs : présentes dès l'affichage, elles s'écartent avec le volet gauche */
(() => {
  const gate = document.querySelector('.gate'), els = [...document.querySelectorAll('.gate__fleurs .fl')];
  if (!gate || !els.length || !window.gsap || !document.documentElement.classList.contains('motion')) return;
  const PLAN = { loin: { souris: 5, x: 84, y: -6, r: 5, s: 1.12, t: 0.55 }, milieu: { souris: 11, x: 98, y: -20, r: 12, s: 1.24, t: 0.46 }, pres: { souris: 17, x: 88, y: -26, r: 9, s: 1.34, t: 0.4 } };
  const items = els.map(el => ({ img: el.firstElementChild, ombre: el.classList.contains('fl--ombre'), p: PLAN[['loin', 'milieu', 'pres'].find(k => el.classList.contains('fl--' + k))] }));
  const unit = () => els[0].offsetWidth / parseFloat(getComputedStyle(els[0]).getPropertyValue('--s'));

  /* ── Profondeur au survol (souris seulement) : l'ombre reste sur le papier, la fleur bouge devant ── */
  let move = null;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const to = items.map(i => ({ k: i.p.souris * (i.ombre ? 0.3 : 1), x: gsap.quickTo(i.img, 'x', { duration: 0.9, ease: 'power3.out' }), y: gsap.quickTo(i.img, 'y', { duration: 0.9, ease: 'power3.out' }) }));
    move = e => to.forEach(t => { t.x((0.5 - e.clientX / innerWidth) * 2 * t.k); t.y((0.5 - e.clientY / innerHeight) * 2 * t.k); });
    gate.addEventListener('pointermove', move);
  }

  /* ── Ouverture ── */
  let out = null;
  gate.addEventListener('click', () => {
    if (out) { out.progress(1); return; }
    move && gate.removeEventListener('pointermove', move);
    const u = unit();
    gsap.killTweensOf(items.map(i => i.img));
    out = gsap.timeline();
    items.forEach(({ img, ombre, p }) => {
      out.to(img, { x: -p.x * u, y: p.y * u, rotation: p.r, scale: p.s, duration: 2, ease: 'power2.inOut' }, p.t);
      if (ombre) out.to(img, { opacity: 0, duration: 0.9, ease: 'power2.out' }, p.t + 0.35);   // la fleur quitte le papier, son ombre se dissout
    });
  });
})();
