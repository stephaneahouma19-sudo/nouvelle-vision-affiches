# NOUVELLE VISION — Générateur d'affiches

Application web statique, responsive et sans backend permettant à l'équipe **NOUVELLE VISION** (Association des Étudiants de Nikki, section Abomey-Calavi) de générer deux profils d'affiches au format exact **1080 × 1350 px**, sur une seule et même composition graphique :

- **Membre du bureau** : photo obligatoire, nom, prénoms, poste convoité.
- **Je soutiens l'équipe** : photo facultative (initiales sinon), nom, prénoms, profession et texte exact « Je soutiens l'équipe NOUVELLE VISION ».

Slogan officiel conservé à l'identique : « Une vision pour la renaissance de l'AEN parce que nous ferons de l'AEN notre combat ». Devise conservée : « Innover aujourd'hui, construire demain ».

## Technologies

HTML5, CSS3, JavaScript natif (ES5/ES2015 compatible), Canvas API. Aucun framework, aucun bundler, aucun backend, aucune base de données, aucun compte utilisateur.

## Structure

```
index.html                  Page unique (accueil, générateur, explications de partage)
assets/css/style.css        Design system responsive, mobile-first
assets/js/config.js         Textes, couleurs, postes, professions, URL publique
assets/js/app.js            Interface, validations, recadrage, export, partage
assets/js/poster.js         Moteur Canvas : un modèle unique 1080 × 1350 pour les deux profils
assets/images/              Logos officiels + favicon
vercel.json                 Configuration statique Vercel
```

## Lancement local

Trois options, sans installation de dépendances :

1. Ouvrez simplement `index.html` dans un navigateur moderne.
2. Serveur local Python :
   ```bash
   python -m http.server 8080
   ```
   puis ouvrez `http://localhost:8080`.
3. Serveur local Node :
   ```bash
   npx serve .
   ```

Pour une URL de partage correcte (WhatsApp, Facebook), utilisez un serveur HTTP local ou le site déployé : l'application prend automatiquement l'URL courante comme lien public.

## Déploiement Vercel

1. Importez le dossier comme nouveau projet Vercel (framework : *Other* / statique).
2. Build Command : laissez vide. Output Directory : `.` (ou laissez la détection automatique).
3. Déployez. Aucune variable d'environnement n'est requise.
4. Si vous utilisez un domaine définitif, renseignez `site.siteUrl` dans `assets/js/config.js` avec son URL complète (`https://…`) pour que tous les messages de partage utilisent toujours cette adresse canonique.

## Identité visuelle et logos

Le logo principal `assets/images/logo-nouvelle-vision.png` est intégré tel quel sur la page d'accueil, dans l'en-tête, dans le générateur, en pied de page et sur les deux profils d'affiches. Il est dessiné en `contain` sur un panneau blanc : aucune déformation, aucun rognage, devise intacte. Le logo AEN reste secondaire et n'est pas utilisé dans les affiches.

Charte retenue (vert et blanc dominants, nuances relevées sur le logo) :

| Rôle | Couleur |
|---|---|
| Vert principal | `#0B6B35` |
| Vert profond (textes et bandeaux) | `#01451F` |
| Vert vif (boutons) | `#0F9B55` |
| Vert clair | `#8FE0A6` |
| Fond blanc / vert pâle | `#FFFFFF` / `#EAF7EE` |
| Or du logo (accent ponctuel) | `#F3BD01` |

Le bleu présent dans l'image du logo n'est pas repris comme couleur d'interface.

## Personnalisation

Tout est dans `assets/js/config.js` :

- `site.slogan`, `site.motto`, `site.section` : textes officiels ;
- `site.siteUrl` : URL publique canonique (facultatif) ;
- `positions` : liste déroulante des postes du bureau. Liste officielle de 7 options, dans cet ordre : `Vice-Président (01)`, `Secrétaire Général (01)`, `Trésorier Général Adjoint (01)`, `Organisateur (01)`, `Commissaire aux comptes 1`, `Commissaire aux comptes 2`, `Responsable chargé des affaires féminines (01)` ;
- `professions` : suggestions de la saisie du formulaire de soutien ;
- `theme` : palette de couleurs des affiches.

Modifiez le fichier, enregistrez, rechargez la page. Aucune compilation.

## Vie privée

Tout le traitement (photo, recadrage, rendu Canvas, export) se fait dans le navigateur du visiteur. Les photos ne sont pas téléchargées sur un serveur et ne sont pas conservées après la fermeture de la page. L'application ne prétend pas partager les données entre visiteurs et ne dispose d'aucun espace serveur.

## Partage

- **Partager depuis mon appareil** : utilise la Web Share API avec le fichier PNG lorsque `navigator.canShare` le permet ; sinon propose le téléchargement du PNG.
- **WhatsApp** : ouvre `wa.me` avec un message prérempli incluant le slogan et le lien du site.
- **Facebook** : ouvre le partageur officiel avec l'URL du site et le message.
- **Copier le message** : copie le texte et le lien (avec solution de repli).

Le navigateur ne peut pas publier directement dans une story ou un statut à la place de l'utilisateur : l'application télécharge l'affiche et prépare le message ; la publication finale reste manuelle dans l'application concernée. Cela est expliqué dans l'interface.

## Tests à effectuer

1. **Parcours membre** : choisir « Membre du bureau » → continuer → essayer de générer sans photo (message d'erreur attendu) → ajouter une photo → déplacer/zoomer dans la fenêtre de recadrage → appliquer → saisir nom, prénoms, poste → générer → vérifier l'aperçu → télécharger.
2. **Parcours soutien** : revenir en arrière, choisir « Je soutiens l'équipe » → générer **sans photo** (initiales attendues) → vérifier la présence du texte exact → ajouter une photo puis la retirer → vérifier la mise à jour de l'aperçu.
3. **Textes longs** : saisir un nom et une profession très longs ; vérifier qu'aucun texte ne déborde du cadre 1080 × 1350.
4. **Export** : ouvrir le PNG téléchargé et vérifier ses dimensions (1080 × 1350), la netteté et la présence du logo NOUVELLE VISION sur les deux profils.
5. **Partage mobile** : sur Android/iOS, tester « Partager depuis mon appareil » (feuille système avec image) ; sur ordinateur, vérifier le repli vers le téléchargement.
6. **Réseaux sociaux** : tester WhatsApp et Facebook (nouvel onglet avec message prérempli et URL du site), puis « Copier le message ».
7. **Responsive** : vérifier 320 px, 390 px, 768 px et desktop ; aucun débordement horizontal.
8. **Accessibilité** : navigation au clavier (Tab, Entrée, Échap pour fermer les modales), libellés de champs, messages d'erreur annoncés.
9. **Contrôle technique** : `node --check assets/js/config.js && node --check assets/js/poster.js && node --check assets/js/app.js`, puis vérifier l'absence d'erreur dans la console du navigateur.

## Limites connues

- Le partage de fichier natif dépend du navigateur et du système (souvent indisponible sur ordinateur) : le téléchargement PNG est toujours proposé.
- Les réseaux sociaux décident seuls de l'usage du texte prérempli ; l'application ne peut pas forcer la publication.
- Le logo fourni est un JPEG nommé `.png` ; les navigateurs le décodent correctement par détection du contenu. Si un hébergeur impose l'en-tête `nosniff`, renommez-le en `.jpg` et mettez à jour `assets.logoNv` dans `config.js` (le fichier lui-même ne doit pas être réencodé).
