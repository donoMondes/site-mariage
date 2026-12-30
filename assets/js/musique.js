/* Musique du site.
   Elle démarre au geste de l'invité (ouverture des volets), tourne en boucle et reprend au même endroit d'une page à l'autre.
   Web Audio : boucle sans coupure, fondus qui marchent aussi sur iPhone. Un téléphone en mode silencieux reste silencieux. */
(() => {
  const FICHIER = 'assets/audio/musique.mp3';
  const VOLUME = 0.7;                       // 0 à 1
  const boutons = [...document.querySelectorAll('.son')];
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || !boutons.length) { boutons.forEach(b => b.remove()); return; }

  const lire = (s, k) => { try { return s.getItem(k); } catch { return null; } };
  const noter = (s, k, v) => { try { s.setItem(k, v); } catch {} };
  let muet = lire(localStorage, 'sd-muet') === '1';     // le choix de l'invité est gardé pour ses prochaines visites
  let voulu = false;                                     // la musique doit-elle jouer sur cette page ?
  let ctx, gain, piste, chargement, depart = 0, base = +lire(sessionStorage, 'sd-son-t') || 0;

  /* ── Chargement : après la page, pour ne rien ralentir ── */
  const telecharger = () => (chargement ||= fetch(FICHIER).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }));
  const eco = navigator.connection && navigator.connection.saveData;
  const attendue = document.querySelector('.gate') || lire(sessionStorage, 'sd-son');
  const prechauffer = () => { if (!muet && !eco && attendue) telecharger().catch(() => (chargement = null)); };
  document.readyState === 'complete' ? prechauffer() : addEventListener('load', prechauffer);

  const fondu = (v, s) => { const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + s); };
  const position = () => (piste ? (base + ctx.currentTime - depart) % piste.buffer.duration : base);

  let pret = null;
  async function jouer() {
    voulu = true;
    noter(sessionStorage, 'sd-son', '1');
    if (!ctx) { ctx = new Ctx(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); ctx.onstatechange = afficher; }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});     // à faire dans le geste, avant toute attente
    try {
      pret ||= telecharger().then(d => ctx.decodeAudioData(d));
      const son = await pret;
      if (!piste) {
        piste = ctx.createBufferSource(); piste.buffer = son; piste.loop = true; piste.connect(gain);
        base %= son.duration; piste.start(0, base); depart = ctx.currentTime;
      }
      afficher();
      if (voulu && !muet) fondu(VOLUME, 1.6);
    } catch { pret = chargement = null; }
  }

  /* ── Bouton ── */
  // « coupé » aussi tant que le navigateur attend un geste pour laisser passer le son
  const silencieux = () => muet || !voulu || !ctx || (ctx.state !== 'running' && !document.hidden);
  function afficher() {
    const coupe = silencieux();
    boutons.forEach(b => { const c = b.closest('.gate') ? muet : coupe; b.classList.toggle('est-muet', c); b.setAttribute('aria-label', c ? 'Activer la musique' : 'Couper la musique'); b.title = b.getAttribute('aria-label'); });
    dispatchEvent(new CustomEvent('sd:musique', { detail: !coupe && !!piste }));     // fait tourner le vinyle de l'accueil
  }
  boutons.forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();                                 // sur les volets, ce bouton ne doit pas ouvrir l'invitation
    const surVolets = !!b.closest('.gate');
    if (surVolets) muet = !muet;                         // choix fait avant d'ouvrir
    else if (silencieux()) { muet = false; jouer(); }
    else { muet = true; fondu(0, 0.25); setTimeout(() => muet && ctx.suspend(), 300); }
    noter(localStorage, 'sd-muet', muet ? '1' : '0');
    if (!muet) prechauffer();
    afficher();
  }));

  /* ── Départ avec les volets, ou reprise sur la page suivante ── */
  addEventListener('sd:ouverture', () => { noter(sessionStorage, 'sd-son', '1'); if (!muet) jouer(); afficher(); });
  if (lire(sessionStorage, 'sd-son') === '1' && !muet) {
    jouer();
    // Certains navigateurs (Safari) attendent un geste sur chaque page : le premier toucher relance la musique
    const relancer = e => { if (e.target.closest && e.target.closest('.son')) return; if (!muet && ctx && ctx.state !== 'running' && !document.hidden) ctx.resume(); if (ctx && ctx.state === 'running') fin(); };
    const types = ['pointerup', 'touchend', 'click', 'keydown'], fin = () => types.forEach(t => removeEventListener(t, relancer, true));
    types.forEach(t => addEventListener(t, relancer, true));
  }

  /* ── On se tait quand l'invité quitte l'onglet ou la page ── */
  const memoriser = () => { if (piste) noter(sessionStorage, 'sd-son-t', position().toFixed(2)); };
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !voulu) return;
    if (document.hidden) { memoriser(); ctx.suspend(); } else if (!muet) ctx.resume().catch(() => {});
  });
  addEventListener('pagehide', memoriser);
  addEventListener('pageshow', e => { if (e.persisted && ctx && voulu && !muet) ctx.resume().catch(() => {}); });
  afficher();
})();
