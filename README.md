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

`lieu.html` présente l'église (cérémonie), puis le Château Arribas (réception), avec un plan Google Maps intégré et des boutons Itinéraire, Waze et Copier l'adresse. Les photos des lieux sont `assets/img/eglise.webp` et `assets/img/chateau.webp` (format 4:3, 900 × 675 px). Pour en changer, remplace simplement ces fichiers. Les horaires (15h00 à l'église, 18h00 au château) sont repris dans `lieu.html` et dans le programme d'`index.html`.

## Après chaque modification du CSS ou du JS

Envoie **tout le dossier** sur GitHub, pas seulement les pages HTML. Pense aussi à changer le numéro `?v=…` à la fin de `style.css` et `main.js` dans `index.html` et `lieu.html` (par exemple la date du jour) : les navigateurs rechargent alors forcément les nouveaux fichiers.

## Profondeur et parallaxe

- **Le cadre :** un passe-partout crème avec un filet doré entoure l'écran (sur ordinateur), avec une ombre douce vers l'intérieur et une vignette sur les bords. On a l'impression de regarder dans une boîte. Il est fixe et sans animation, donc gratuit pour la fluidité.
- **La parallaxe :** au défilement, trois plans bougent à des vitesses différentes. Le décor lointain (amarante, mosaïque de mots) descend, le contenu reste en place, et les objets proches (pochette, sceau, enveloppe, photos des lieux) remontent plus vite. Seul `transform` est animé, et uniquement piloté par le défilement.
- **Profondeur de champ :** chaque bloc (programme, titres, cartes, FAQ, réponse, lieux) monte du fond flou et un peu plus petit, devient net au centre de l'écran, puis s'enfonce en sortant par le haut. Le flou va jusqu'à 6 px sur ordinateur ; sur téléphone il n'y a pas de flou, pour rester fluide.
- **Moins d'animations :** si l'appareil le demande, il n'y a ni parallaxe ni profondeur de champ, mais le cadre reste.

## Notes

- Animations : GSAP 3 (ScrollTrigger, SplitText), en local dans `assets/js/`.
- Si le téléphone ou l'ordinateur demande de réduire les animations, le site s'affiche directement, sans mouvement.
- L'intro du sceau attend que l'invité appuie sur le sceau (clic, toucher, Entrée ou Espace) avant d'ouvrir la page d'accueil. Elle ne s'affiche qu'une fois par visite.
- `<meta name="robots" content="noindex">` empêche Google d'indexer le site.
