/* Réponses des invités · Sarah & Donovan
   POST /api/reponse   enregistre les lignes d'un foyer (ou remplace sa réponse précédente)
   GET  /reponses      page privée des mariés, protégée par le secret MOT_DE_PASSE */

const MAX_PERSONNES = 12, MAX_NOM = 80, MAX_REGIME = 200;
const RIEN = /^(aucune?|non|rien|ras|n[ée]ant|pas de r[ée]gime|sans|[-./x]+)\.?$/i;                      // « aucun » = pas de régime
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    try {
      if (pathname === '/api/reponse') return await enregistrer(req, env);
      if (pathname === '/reponses' || pathname.startsWith('/reponses/')) return await prive(req, env, pathname);
    } catch (e) {
      console.error('erreur', e && e.message);
      return pathname.startsWith('/api/') ? json({ erreur: 'Un souci technique est survenu. Réessayez dans un instant.' }, 500)
        : html('Souci technique', '<p>La base de données ne répond pas. Réessayez dans un instant.</p>', 500);
    }
    return new Response('Introuvable', { status: 404 });
  },
};

/* ───── Base de données : les tables se créent toutes seules ───── */
let pret;
function preparer(env) {
  pret ??= env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS reponses (
      id INTEGER PRIMARY KEY AUTOINCREMENT, foyer TEXT NOT NULL, rang INTEGER NOT NULL,
      nom TEXT NOT NULL, present INTEGER NOT NULL, regime TEXT NOT NULL DEFAULT '', recu_le TEXT NOT NULL)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS par_foyer ON reponses (foyer)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS essais (qui TEXT NOT NULL, quoi TEXT NOT NULL, quand INTEGER NOT NULL)'),
  ]).catch(e => { pret = undefined; throw e; });
  return pret;
}

/* ───── Enregistrer une réponse ───── */
async function enregistrer(req, env) {
  if (req.method !== 'POST') return json({ erreur: 'Méthode non autorisée.' }, 405);
  if (!memeSite(req) || !(req.headers.get('Content-Type') || '').startsWith('application/json')) return json({ erreur: 'Envoi refusé.' }, 403);
  const texte = await req.text();
  if (texte.length > 20000) return json({ erreur: 'Réponse trop longue.' }, 413);
  let d; try { d = JSON.parse(texte); } catch { return json({ erreur: 'Envoi illisible.' }, 400); }
  if (!d || typeof d !== 'object') return json({ erreur: 'Envoi illisible.' }, 400);
  if (d.site) return json({ ok: true, foyer: crypto.randomUUID() });          // champ piège : seul un robot le remplit

  if (!Array.isArray(d.personnes) || !d.personnes.length) return json({ erreur: 'Ajoutez au moins une personne.' }, 400);
  if (d.personnes.length > MAX_PERSONNES) return json({ erreur: `${MAX_PERSONNES} personnes au maximum par réponse.` }, 400);
  const personnes = [];
  for (const p of d.personnes) {
    const nom = propre(p?.nom, MAX_NOM);
    if (nom.length < 2) return json({ erreur: 'Il manque un nom.' }, 400);
    if (typeof p.present !== 'boolean') return json({ erreur: `Indiquez oui ou non pour ${nom}.` }, 400);
    personnes.push({ nom, present: p.present ? 1 : 0, regime: p.present ? propre(p.regime, MAX_REGIME).replace(RIEN, '') : '' });
  }

  await preparer(env);
  if (await trop(req, env, 'envoi', 20, 3600)) return json({ erreur: 'Beaucoup d’envois d’un coup. Réessayez dans une heure.' }, 429);
  const foyer = typeof d.foyer === 'string' && UUID.test(d.foyer) ? d.foyer : crypto.randomUUID();
  const recu = new Date().toISOString();
  await env.DB.batch([                                                         // tout passe, ou rien
    env.DB.prepare('DELETE FROM reponses WHERE foyer = ?').bind(foyer),
    ...personnes.map((p, i) => env.DB.prepare('INSERT INTO reponses (foyer, rang, nom, present, regime, recu_le) VALUES (?,?,?,?,?,?)')
      .bind(foyer, i, p.nom, p.present, p.regime, recu)),
  ]);
  return json({ ok: true, foyer });
}

/* ───── Page privée ───── */
async function prive(req, env, chemin) {
  if (!env.MOT_DE_PASSE) return html('Page à activer', `<p>Il reste à choisir votre mot de passe dans Cloudflare&nbsp;: ouvrez le Worker, puis
    <b>Settings → Variables and Secrets → Add</b>, type <b>Secret</b>, nom <code>MOT_DE_PASSE</code>, puis <b>Deploy</b>.</p>`, 503);
  if (req.method === 'POST' && !memeSite(req)) return html('Refusé', '<p>Demande refusée.</p>', 403);
  await preparer(env);

  if (chemin === '/reponses/entrer' && req.method === 'POST') {
    if (await trop(req, env, 'entree', 10, 900)) return connexion('Trop d’essais. Réessayez dans un quart d’heure.', 429);
    const f = await req.formData();
    if (!await pareil(String(f.get('mot') || ''), env.MOT_DE_PASSE)) return connexion('Ce n’est pas le bon mot de passe.', 401);
    const fin = Date.now() + 30 * 864e5;
    return vers('/reponses', `mariage=${fin}.${await signer(env, fin)}; Path=/reponses; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict`);
  }
  if (!await connecte(req, env)) return chemin === '/reponses' ? connexion() : vers('/reponses');

  if (req.method === 'POST' && chemin === '/reponses/sortir') return vers('/reponses', 'mariage=; Path=/reponses; Max-Age=0; HttpOnly; Secure; SameSite=Strict');
  if (req.method === 'POST' && chemin === '/reponses/supprimer') {
    const id = Number((await req.formData()).get('id'));
    if (Number.isInteger(id)) await env.DB.prepare('DELETE FROM reponses WHERE id = ?').bind(id).run();
    return vers('/reponses');
  }
  const { results } = await env.DB.prepare('SELECT * FROM reponses ORDER BY recu_le DESC, foyer, rang').all();
  if (chemin === '/reponses/export.csv') return csv(results);
  return chemin === '/reponses' ? liste(results) : vers('/reponses');
}

function liste(L) {
  const oui = L.filter(p => p.present), foyers = new Set(L.map(p => p.foyer)).size, cle = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const vus = {}; L.forEach(p => { (vus[cle(p.nom)] ??= new Set()).add(p.foyer); });
  const reg = {}; oui.filter(p => p.regime).forEach(p => { (reg[cle(p.regime) || p.regime] ??= { t: p.regime, noms: [] }).noms.push(p.nom); });
  const date = s => new Date(s).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  let avant;
  const lignes = L.map(p => {
    const debut = p.foyer !== avant; avant = p.foyer;
    return `<tr class="${debut ? 'debut' : ''}"><th scope="row">${e(p.nom)}${vus[cle(p.nom)].size > 1 ? ' <mark>en double ?</mark>' : ''}</th>
      <td><span class="${p.present ? 'oui' : 'non'}">${p.present ? 'Oui' : 'Non'}</span></td><td>${e(p.regime) || '<i>·</i>'}</td><td class="quand">${debut ? date(p.recu_le) : ''}</td>
      <td><details><summary>Retirer</summary><form method="post" action="/reponses/supprimer"><input type="hidden" name="id" value="${p.id}"><button>Oui, retirer</button></form></details></td></tr>`;
  }).join('');
  return html('Les réponses', `
    <div class="totaux"><p><b>${oui.length}</b>viennent</p><p><b>${L.length - oui.length}</b>ne viennent pas</p><p><b>${foyers}</b>${foyers > 1 ? 'cartons reçus' : 'carton reçu'}</p></div>
    ${Object.keys(reg).length ? `<section><h2>Pour le traiteur</h2><ul>${Object.values(reg).sort((a, b) => b.noms.length - a.noms.length).map(r => `<li><b>${r.noms.length} × ${e(r.t)}</b><span>${r.noms.map(e).join(', ')}</span></li>`).join('')}</ul></section>` : ''}
    <section><h2>Tous les invités</h2>${L.length ? `<div class="table"><table><thead><tr><th>Nom</th><th>Réponse</th><th>Alimentation</th><th>Reçue le</th><th><span class="cache">Action</span></th></tr></thead><tbody>${lignes}</tbody></table></div>` : '<p>Aucune réponse pour l’instant.</p>'}</section>
    <div class="actions"><a class="bouton" href="/reponses/export.csv">Télécharger pour Excel</a><form method="post" action="/reponses/sortir"><button class="lien">Se déconnecter</button></form></div>`);
}
function csv(L) {
  const c = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };   // pas de formule dans Excel
  const n = {}; let k = 0;
  const t = [['Carton', 'Nom', 'Présent', 'Alimentation', 'Reçue le'], ...L.map(p => [n[p.foyer] ??= ++k, p.nom, p.present ? 'Oui' : 'Non', p.regime,
    new Date(p.recu_le).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })])].map(l => l.map(c).join(';')).join('\r\n');
  return new Response('\ufeff' + t, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="reponses-mariage.csv"', ...SUR } });
}
const connexion = (msg = '', code = 200) => html('Espace des mariés', `<form class="entree" method="post" action="/reponses/entrer">
  <label for="mot">Mot de passe</label><input id="mot" name="mot" type="password" autocomplete="current-password" required autofocus${msg ? ' aria-describedby="err"' : ''}>
  ${msg ? `<p class="err" id="err" role="alert">${msg}</p>` : ''}<button class="bouton">Entrer</button></form>`, code);

/* ───── Outils ───── */
const SUR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const json = (o, status = 200) => Response.json(o, { status, headers: SUR });
const vers = (Location, cookie) => new Response(null, { status: 303, headers: { Location, ...SUR, ...(cookie && { 'Set-Cookie': cookie }) } });
const e = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const propre = (s, n) => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const memeSite = req => { const o = req.headers.get('Origin'); try { return !!o && new URL(o).host === new URL(req.url).host; } catch { return false; } };
const octets = s => new TextEncoder().encode(s);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pareil(a, b) { const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', octets(s)).then(hex))); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return !d; }
async function signer(env, quoi) { const k = await crypto.subtle.importKey('raw', octets('mariage:' + env.MOT_DE_PASSE), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, octets(String(quoi)))); }
async function connecte(req, env) { const m = /(?:^|;\s*)mariage=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get('Cookie') || ''); return !!m && Number(m[1]) > Date.now() && await pareil(m[2], await signer(env, m[1])); }
async function trop(req, env, quoi, max, secondes) {           // l'adresse IP n'est gardée que brouillée, et une heure au plus
  const qui = (await signer({ MOT_DE_PASSE: env.MOT_DE_PASSE || 'sel' }, req.headers.get('CF-Connecting-IP') || '')).slice(0, 24), t = Date.now();
  const r = await env.DB.batch([
    env.DB.prepare('DELETE FROM essais WHERE quand < ?').bind(t - 36e5),
    env.DB.prepare('INSERT INTO essais (qui, quoi, quand) VALUES (?,?,?)').bind(qui, quoi, t),
    env.DB.prepare('SELECT COUNT(*) AS n FROM essais WHERE qui = ? AND quoi = ? AND quand > ?').bind(qui, quoi, t - secondes * 1000),
  ]);
  return r[2].results[0].n > max;
}
const html = (titre, corps, status = 200) => new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${titre} · Sarah &amp; Donovan</title><link rel="icon" href="/assets/img/cire-mini.webp"><style>
@font-face{font-family:PF;font-style:italic;font-weight:400 900;src:url(/assets/fonts/playfair-italic.woff2)}@font-face{font-family:J;font-weight:100 900;src:url(/assets/fonts/jost.woff2)}
*{box-sizing:border-box}body{margin:0;background:url(/assets/img/papier-ivoire.webp) 0 0/820px #F8EFDF;color:#461312;font:400 16px/1.5 J,system-ui,sans-serif}
header{background:#461312;color:#FFF8EB;padding:20px clamp(18px,4vw,48px);display:flex;align-items:center;gap:16px}header img{width:54px;height:54px}h1{font:italic 400 clamp(28px,5vw,42px)/1.1 PF,serif;margin:0}
main{max-width:1060px;margin:0 auto;padding:32px clamp(16px,4vw,40px) 70px}h2{font:italic 400 28px/1.2 PF,serif;margin:42px 0 14px}
.totaux{display:flex;flex-wrap:wrap;gap:12px 48px}.totaux p{margin:0;color:#5b4032}.totaux b{display:block;font:400 56px/1 PF,Georgia,serif;font-style:italic;color:#461312;font-variant-numeric:lining-nums}
ul{list-style:none;margin:0;padding:0}li{display:flex;flex-wrap:wrap;gap:2px 18px;padding:10px 0;border-top:1px solid #46131226}li b{font-weight:600;min-width:220px}li span{color:#5b4032}
.table{overflow-x:auto}table{width:100%;border-collapse:collapse;background:#fffdf6a8}th,td{text-align:left;padding:11px 14px;vertical-align:top}thead th{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:500;color:#5a5c26}
tbody th{font-weight:600;min-width:150px}tr.debut>*{border-top:1px solid #46131240}.oui,.non{display:inline-block;padding:1px 12px;border-radius:20px;font-weight:500}.oui{background:#5a5c26;color:#fff}.non{border:1px solid #46131266}
.quand{white-space:nowrap;color:#5b4032}mark{background:#E9C98E;color:#461312;padding:1px 7px;font-size:13px;font-weight:500}summary{cursor:pointer;color:#5b4032;text-decoration:underline;text-underline-offset:3px}td form{margin-top:8px}
button,.bouton{font:500 15px J,sans-serif;cursor:pointer;min-height:44px;padding:10px 20px;border:0;background:#461312;color:#FFF8EB;text-decoration:none;display:inline-flex;align-items:center}.lien{background:none;color:#461312;text-decoration:underline;text-underline-offset:4px}
.actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:32px}.entree{max-width:360px;display:grid;gap:12px}.entree input{font:400 17px J,sans-serif;padding:13px 14px;border:1px solid #46131280;background:#fffdf6;color:#461312;min-width:0}.entree button{justify-content:center}
.err{margin:0;color:#8a1414;font-weight:500}.cache{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}:focus-visible{outline:2px solid #A0623A;outline-offset:3px}code{background:#46131214;padding:1px 6px}
</style></head><body><header><img src="/assets/img/cire-mini.webp" alt=""><h1>${titre}</h1></header><main>${corps}</main></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", ...SUR } });
