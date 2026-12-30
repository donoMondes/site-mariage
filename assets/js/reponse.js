/* Le carton-réponse : une ligne par personne, envoyées ensemble à la base de données. */
(() => {
  const f = document.getElementById('reponse');
  if (!f) return;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const boite = $('.lignes', f), modele = $('#ligne'), err = $('.carton__err', f), ajouter = $('.ajouter', f), envoyer = $('.carton__env', f), merci = $('.merci');
  const MAX = 12, CLE = 'sd-reponse', doux = document.documentElement.classList.contains('motion');
  let n = 0;
  // Cet appareil retient la réponse envoyée, pour pouvoir la modifier sans la doubler
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || null; } catch { return null; } };
  const garder = v => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* navigation privée */ } };
  const entrer = (el, dy = 10) => doux && el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' });

  function ligne(p = {}, anime = false) {
    const el = modele.content.firstElementChild.cloneNode(true), id = ++n;
    const nom = $('.ligne__nom input', el), reg = $('.ligne__reg input', el), radios = $$('[type=radio]', el);
    nom.name = `nom-${id}`; reg.name = `regime-${id}`; radios.forEach(r => { r.name = `present-${id}`; });
    nom.value = p.nom || ''; reg.value = p.regime || '';
    if (typeof p.present === 'boolean') radios[p.present ? 0 : 1].checked = true;
    const maj = () => { const non = radios[1].checked; el.classList.toggle('est-non', non); reg.disabled = non; };
    radios.forEach(r => r.addEventListener('change', () => { maj(); $('.ligne__oui', el).removeAttribute('aria-invalid'); err.textContent = ''; }));
    nom.addEventListener('input', () => { nom.removeAttribute('aria-invalid'); err.textContent = ''; });
    $('.ligne__x', el).addEventListener('click', () => {
      const suivant = el.nextElementSibling || el.previousElementSibling;
      el.remove(); compter(); err.textContent = ''; $('.ligne__nom input', suivant)?.focus();
    });
    maj(); boite.append(el); compter();
    if (anime) { entrer(el, -8); nom.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', behavior: doux ? 'smooth' : 'auto' }); }
    return el;
  }
  function compter() {
    const L = $$('.ligne', boite);
    L.forEach((el, i) => {
      $('legend', el).textContent = `Personne ${i + 1}`;
      const x = $('.ligne__x', el); x.hidden = L.length < 2; x.setAttribute('aria-label', `Retirer la personne ${i + 1}`);
    });
    ajouter.hidden = L.length >= MAX;
  }
  function remplir(L) { boite.replaceChildren(); (L && L.length ? L : [{}]).forEach(p => ligne(p)); }

  function relever() {
    let faux = null;
    const L = $$('.ligne', boite).map(el => {
      const nom = $('.ligne__nom input', el), choix = $('[type=radio]:checked', el), oui = $('.ligne__oui', el);
      nom.value = nom.value.replace(/\s+/g, ' ').trim();
      if (nom.value.length < 2) { nom.setAttribute('aria-invalid', 'true'); faux ??= [nom, 'Il manque un prénom et un nom.']; }
      if (!choix) { oui.setAttribute('aria-invalid', 'true'); faux ??= [$('input', oui), `Indiquez oui ou non pour ${nom.value || 'cette personne'}.`]; }
      return { nom: nom.value, present: choix?.value === '1', regime: choix?.value === '1' ? $('.ligne__reg input', el).value.trim() : '' };
    });
    if (faux) { err.textContent = faux[1]; faux[0].focus(); return null; }
    return L;
  }

  function remercier(L) {
    const oui = L.filter(p => p.present).length;
    $('h2', merci).textContent = oui ? 'Merci, c’est noté !' : 'Merci de votre réponse';
    $('.merci__mot', merci).textContent = oui ? 'On a hâte de vous retrouver le 17 avril. Gardez de l’énergie pour la piste.' : 'Vous allez nous manquer. On lèvera un verre à votre santé.';
    $('ul', merci).replaceChildren(...L.map(p => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = p.nom; s.textContent = p.present ? 'Vient' : 'Ne vient pas'; li.append(b, s);
      if (p.regime) { const em = document.createElement('em'); em.textContent = p.regime; li.append(em); }
      return li;
    }));
    f.hidden = true; merci.hidden = false;
  }
  const montrer = el => { entrer(el, 14); el.scrollIntoView({ block: 'center', behavior: doux ? 'smooth' : 'auto' }); };

  ajouter.addEventListener('click', () => ligne({}, true));
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (envoyer.getAttribute('aria-busy') === 'true') return;
    err.textContent = '';
    const personnes = relever(); if (!personnes) return;
    const mot = $('span', envoyer), avant = mot.textContent;
    envoyer.setAttribute('aria-busy', 'true'); mot.textContent = 'Envoi en cours…';
    try {
      const r = await fetch('/api/reponse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout?.(20000),
        body: JSON.stringify({ personnes, foyer: lire()?.foyer, site: f.elements.site.value }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw Object.assign(new Error(), { mot: d?.erreur });
      garder({ foyer: d.foyer, personnes });
      remercier(personnes); montrer(merci); merci.focus({ preventScroll: true });
    } catch (e) {
      err.textContent = e.mot || 'Votre réponse n’est pas partie. Vérifiez votre connexion, puis réessayez : rien n’est perdu.';
    } finally { envoyer.removeAttribute('aria-busy'); mot.textContent = avant; }
  });
  $('.merci .link').addEventListener('click', () => { merci.hidden = true; f.hidden = false; remplir(lire()?.personnes); montrer(f); $('.ligne__nom input', f).focus({ preventScroll: true }); });

  const deja = lire();
  remplir(deja?.personnes);
  if (deja?.personnes?.length) remercier(deja.personnes);
})();
