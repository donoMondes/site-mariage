# Sarah & Donovan · 17.04.27

Site du mariage. C'est un site statique (HTML, CSS, JS) prêt pour GitHub Pages, sans étape de build.

## Mettre en ligne sur GitHub Pages

1. Crée un dépôt sur GitHub, par exemple `mariage`.
2. Dépose tout le contenu de ce dossier à la racine du dépôt (`index.html` doit être à la racine).
3. Dans le dépôt, va dans **Settings → Pages**. Sous *Build and deployment*, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
4. Le site est en ligne quelques minutes plus tard, à l'adresse `https://<ton-pseudo>.github.io/mariage/`.

### Avec ton propre nom de domaine

1. Achète le domaine (par exemple `sarah-et-donovan.fr`).
2. Dans **Settings → Pages → Custom domain**, entre le domaine.
3. Chez ton registrar, crée un enregistrement `CNAME` pour `www` vers `<ton-pseudo>.github.io`, et les enregistrements `A` de l'apex vers les IP indiquées dans la doc GitHub Pages.
4. Coche **Enforce HTTPS** une fois le certificat prêt.

## À personnaliser

- **Textes** : tout est dans `index.html` (lieu, horaires, FAQ). Les liens à remplacer sont les `href="#"`.
- **Date du compte à rebours** : en haut de `assets/js/main.js`, dans `CONFIG.ceremony`.
- **Lien du Google Form** : dans Google Forms, clique sur **Envoyer → icône lien**, coche « Raccourcir l'URL », puis copie le lien (`https://forms.gle/…`). Colle-le à deux endroits :
  1. dans `assets/js/main.js`, à la ligne `CONFIG.rsvpUrl` ;
  2. dans `index.html`, en remplaçant partout `https://forms.gle/VOTRE-FORMULAIRE` (« Rechercher et remplacer »). Ce lien sert si le JavaScript ne charge pas.

  Un clic sur « Répondre à l'invitation » joue l'animation de la lettre (≈ 3 s), puis ouvre le formulaire dans le même onglet. Si l'appareil demande moins d'animations, le formulaire s'ouvre directement dans un nouvel onglet.

## Page « Les lieux »

`lieu.html` présente l'église (cérémonie), puis le Château Arribas (réception), avec un plan Google Maps intégré et des boutons Itinéraire, Waze et Copier l'adresse. Pour les photos, dépose `assets/img/eglise.webp` et `assets/img/chateau.webp` (format paysage 4:3, environ 900 px de large) : elles apparaissent posées sur le plan, comme des tirages. Tant qu'un fichier manque, son cadre est simplement masqué. Les horaires (15h00 à l'église, 18h00 au château) sont repris dans `lieu.html` et dans le programme d'`index.html`.

## Notes

- Animations : GSAP 3 (ScrollTrigger, SplitText), en local dans `assets/js/`.
- Si le téléphone ou l'ordinateur demande de réduire les animations, le site s'affiche directement, sans mouvement.
- L'intro du sceau ne se joue qu'une fois par visite.
- `<meta name="robots" content="noindex">` empêche Google d'indexer le site.
