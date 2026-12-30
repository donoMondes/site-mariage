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
- L'ouverture attend que l'invité touche l'écran (clic, toucher, Entrée ou Espace) avant d'ouvrir la page d'accueil. Elle ne s'affiche qu'une fois par visite.
- `<meta name="robots" content="noindex">` empêche Google d'indexer le site.

## Le cachet de cire

- `assets/img/cire.webp` : le cachet complet (accueil, ouverture).
- `assets/img/cire-mini.webp` : la version pour les petites tailles, initiales plus grandes (enveloppe, icône d'onglet).
- `assets/img/cire-tournee.webp` et `cire-flanc.webp` : le cachet éclairé de côté et sa tranche, pour la rotation avec le volet droit.
- Pour le placer ailleurs : `<div class="cire"></div>` ou `<div class="cire cire--mini"></div>`, avec une largeur et `aspect-ratio:1`.

## L'ouverture

- Deux volets de papier tenus par le cachet, avec une amarante et deux cosmos. Fichiers : `assets/css/ouverture.css`, `assets/js/ouverture.js`, images dans `assets/img/fleurs/`.
- Elle s'affiche une fois par visite. Pour la revoir : ferme l'onglet et rouvre le site, ou utilise une fenêtre de navigation privée.
- Épaisseur des volets : `--t` dans `ouverture.css`. La scène est éclairée d'en haut à droite.

## La musique

- Fichier : `assets/audio/musique.mp3` (2 min 31, en boucle). Pour en changer, remplace ce fichier par un autre du même nom, ou modifie `FICHIER` dans `assets/js/musique.js`. Au prochain déploiement, change aussi son nom si les visiteurs entendent encore l'ancienne (cache de 7 jours).
- Volume : `VOLUME` dans `musique.js`, de 0 à 1.
- Elle démarre quand l'invité ouvre les volets, continue sur la page des lieux, se tait quand on quitte l'onglet, et le choix « coupé » est retenu pour les visites suivantes.
- Les navigateurs interdisent le son avant un geste : après un rechargement de page, elle peut attendre le premier toucher.
- Le vinyle de l'accueil (`vinyle.webp`, et ses reflets fixes dans `vinyle-reflet.webp`) tourne à 33 tours ⅓ quand la musique joue et s'arrête quand on la coupe. Pour le ralentir, augmente `duration` dans la partie « Le vinyle » de `main.js`.

## Le papier ivoire

- `assets/img/papier-ivoire.webp` : la texture de papier épais, en tuile sans raccord. Elle est réglée au début de `style.css` : `--ivoire` (pages) et `--ivoire-clair` (cartons, cartes, cadres).
- Pour l'atténuer, augmente les deux dernières lettres de `#fffdf68c` (00 = texture pleine, ff = invisible).

## Fleurs et tissus qui flottent

Les images sont dans `assets/img/deco/` : des cosmos et une amarante gravés (bordeaux, vert sage) et des morceaux de tissus drapés
(kanvô béninois, pagne, madras martiniquais), tous avec le même effet hachuré que le cosmos de la pochette.

Dans `index.html` et `lieu.html`, chaque pièce est une ligne `<div class="vol …">` entre `<!-- envol -->` et `<!-- /envol -->` :

- `--x`, `--w` : position et largeur sur ordinateur, en % de la largeur de l'écran ; `--y` : hauteur dans la section ;
- `--r` : inclinaison ; `--o` : opacité ;
- `--mx`, `--my`, `--mw`, `--mo` : les mêmes réglages sur téléphone (sans eux, la pièce y est masquée par `vol--large`) ;
- `data-course` : amplitude de la parallaxe en pixels (négatif = l'autre sens) ; `data-tour` : rotation pendant le défilement.

Pour retirer une pièce, supprimez sa ligne.

## L'enveloppe de réponse

Elle est faite de calques 3D alignés, dans `assets/img/lettre/` : dos doublé, poche, ombre du rabat, rabat fermé, rabat ouvert, carton.
Le cachet (`cire.webp`) est posé au centre exact et bouge avec le rabat. Les textes du carton se changent dans `.env__letter`
(deux fois dans `index.html`, une fois dans `lieu.html`).
