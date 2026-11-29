<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=210&color=0:070A10,55:0B2A33,100:0FB5A0&text=Portfolio&fontColor=E8F3F1&fontSize=50&fontAlignY=36&desc=Lacina%20Sidib%C3%A9%20%C2%B7%20Robotique%20%26%20IA&descAlignY=57&descSize=18&animation=fadeIn" alt="Portfolio de Lacina Sidibé" width="100%" />

<p>
  <a href="https://lacinasidibe114-sudo.github.io/lacina-portfolio/"><img src="https://img.shields.io/badge/Voir_le_site-en_ligne-0FB5A0?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Voir le site" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/HTML-CSS-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML et CSS" />
  <img src="https://img.shields.io/badge/JavaScript-modules_ES-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/GSAP-ScrollTrigger_%C2%B7_Flip-88CE02?style=flat-square&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/GitHub_Pages-d%C3%A9ploiement_auto-222222?style=flat-square&logo=github&logoColor=white" alt="GitHub Pages" />
</p>

</div>

<a href="https://lacinasidibe114-sudo.github.io/lacina-portfolio/"><img src="assets/img/og.jpg" alt="Aperçu du portfolio : simulation SLAM en direct dans l'en-tête" width="100%" /></a>

## Le site

Portfolio statique d'un étudiant ingénieur en robotique, sans étape de compilation. Il présente le projet phare (système robotique multimodal), le profil, l'expérience de recherche, les projets phares, la boîte à outils `ros2_control`, les 18 dépôts filtrables, le parcours, les compétences et les certifications.

Les visuels ne sont pas des vidéos : **chaque animation exécute réellement l'algorithme qu'elle illustre**.

| Section | Ce qui tourne dans le navigateur |
|---|---|
| Projet phare | Démo du système multimodal : une phrase en langage naturel traverse voix → LLM → vision → sûreté → ROS 2, puis une tête, un bras, un véhicule ou un humanoïde exécute la commande |
| En-tête | Simulation SLAM : lancer de 240 rayons LiDAR, grille d'occupation à 10 cm construite en direct, arrêt de sécurité à zones. La souris joue le rôle d'une personne détectée par le LiDAR. |
| Perception humaine | Squelette, boîte englobante et ratio largeur/hauteur : la méthode 1 de détection de chute (seuil 0,9) |
| Capture the Flag | Recherche A* pas à pas sur une grille aléatoire (8-connexité, octile), puis suivi du chemin |
| Manipulation | Cinématique inverse CCD d'un bras à 3 segments, qui suit la souris |
| Locomotion Go2 | Allure de trot (paires diagonales) avec cinématique inverse des pattes |
| HospiBot | Navigation entre les 8 services de l'hôpital simulé sur le réseau de couloirs |
| Recherche | Partitions floues qui se déforment du réglage manuel (valeurs réelles du contrôleur) vers une partition de Ruspini |

## Choix techniques

- **Aucune dépendance de build** : HTML, CSS et modules JavaScript natifs. Les bibliothèques viennent de CDN avec des versions figées (GSAP 3.12.5, Lenis 1.1.13).
- **Animations** : GSAP ScrollTrigger pour les apparitions au défilement, Flip pour le filtrage des dépôts, Lenis pour le défilement fluide, Canvas 2D pour les simulations.
- **Performance** : chaque canvas ne s'anime que lorsqu'il est visible (`IntersectionObserver`), s'arrête quand l'onglet est caché et limite la densité de pixels à 2.
- **Accessibilité** : respect de `prefers-reduced-motion` (contenu complet et visuels figés), navigation au clavier, lien d'évitement, titres découpés lisibles par les lecteurs d'écran.
- **Repli** : si les CDN ne répondent pas, tout le contenu reste visible sans animation.

## Structure

```text
lacina-portfolio/
├── index.html
├── assets/
│   ├── css/main.css
│   ├── js/
│   │   ├── main.js        # défilement, révélations, compteurs, filtres, navigation
│   │   ├── slam.js        # simulation SLAM de l'en-tête
│   │   ├── visuals.js     # visuels des projets phares
│   │   └── data.js        # liste des dépôts affichés
│   ├── img/               # favicon et image d'aperçu
│   └── certificats/       # attestations de formation (PDF)
└── .github/workflows/deploy.yml
```

## Modifier le contenu

- **Ajouter un dépôt** : ajouter un objet dans `REPOS` de [`assets/js/data.js`](assets/js/data.js) (`slug`, `cat`, `title`, `desc`, `tags`, `status` facultatif).
- **Textes, parcours, compétences** : directement dans [`index.html`](index.html).
- **Couleurs et typographie** : variables CSS en tête de [`assets/css/main.css`](assets/css/main.css).

## Lancer en local

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Un serveur HTTP est nécessaire : les modules JavaScript ne se chargent pas depuis `file://`.

## Déploiement

Chaque push sur `main` déclenche [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), qui publie le site sur GitHub Pages (source : *GitHub Actions* dans **Settings → Pages**).

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&section=footer&height=110&color=0:0FB5A0,45:0B2A33,100:070A10" width="100%" alt="" />

</div>
