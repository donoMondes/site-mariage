/* Musique du site.
   Elle démarre au geste de l'invité (ouverture des volets), tourne en boucle et reprend au même endroit d'une page à l'autre.
   Web Audio : boucle sans coupure, fondus qui marchent aussi sur iPhone.
   iPhone en mode silencieux : la musique joue quand même (voir « canal »), puisque l'invité l'a lancée et peut la couper. */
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

  /* ── iPhone et iPad : Safari range Web Audio avec la sonnerie, donc le bouton silencieux le coupe.
        On demande le canal « lecture », celui de la musique et des vidéos, et on le rend dès que la musique se tait. ── */
  const session = navigator.audioSession;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let silence;                                           // iOS plus ancien : un <audio> muet en boucle a le même effet
  function canal(lecture) {
    if (session) { try { session.type = lecture ? 'playback' : 'auto'; } catch {} return; }
    if (!ios) return;
    if (!silence && lecture) {
      const n = 4000, o = new DataView(new ArrayBuffer(44 + n)), mot = (i, t) => [...t].forEach((c, k) => o.setUint8(i + k, c.charCodeAt(0)));
      mot(0, 'RIFF'); o.setUint32(4, 36 + n, true); mot(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 1, true);
      o.setUint32(24, 8000, true); o.setUint32(28, 8000, true); o.setUint16(32, 1, true); o.setUint16(34, 8, true); mot(36, 'data'); o.setUint32(40, n, true);
      for (let i = 0; i < n; i++) o.setUint8(44 + i, 128);
      silence = new Audio(URL.createObjectURL(new Blob([o], { type: 'audio/wav' }))); silence.loop = true;
    }
    if (silence) lecture ? silence.play().catch(() => {}) : silence.pause();
  }
  const reveiller = () => { canal(true); if (ctx.state !== 'running') ctx.resume().catch(() => {}); };   // « suspended », ou « interrupted » après un appel
  const endormir = () => { ctx.suspend(); canal(false); };

  let pret = null;
  async function jouer() {
    voulu = true;
    noter(sessionStorage, 'sd-son', '1');
    canal(true);                                         // avant de créer le son, et dans le geste
    if (!ctx) { ctx = new Ctx(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); ctx.onstatechange = afficher; }
    reveiller();                                         // à faire dans le geste, avant toute attente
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
    else { muet = true; fondu(0, 0.25); setTimeout(() => muet && endormir(), 300); }
    noter(localStorage, 'sd-muet', muet ? '1' : '0');
    if (!muet) prechauffer();
    afficher();
  }));

  /* ── Départ avec les volets, ou reprise sur la page suivante ── */
  addEventListener('sd:ouverture', () => { noter(sessionStorage, 'sd-son', '1'); if (!muet) jouer(); afficher(); });
  if (lire(sessionStorage, 'sd-son') === '1' && !muet) jouer();
  // Safari attend un geste sur chaque page, et coupe le son après un appel ou une alarme : le toucher suivant relance la musique
  const relancer = e => {
    if (e.target.closest && e.target.closest('.son')) return;
    if (ctx && voulu && !muet && ctx.state !== 'running' && !document.hidden) reveiller();
  };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => addEventListener(t, relancer, { capture: true, passive: true }));

  /* ── On se tait quand l'invité quitte l'onglet ou la page ── */
  const memoriser = () => { if (piste) noter(sessionStorage, 'sd-son-t', position().toFixed(2)); };
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !voulu) return;
    if (document.hidden) { memoriser(); endormir(); } else if (!muet) reveiller();
  });
  addEventListener('pagehide', memoriser);
  addEventListener('pageshow', e => { if (e.persisted && ctx && voulu && !muet) reveiller(); });
  afficher();
})();
