/*
 * NOUVELLE VISION — Générateur d'affiches
 * Configuration unique du projet : textes, couleurs, postes, liens.
 *
 * Ce fichier est volontairement simple : modifiez les valeurs ci-dessous,
 * enregistrez, puis rechargez la page. Aucune compilation n'est nécessaire.
 */
(function (global) {
  'use strict';

  var CONFIG = {
    site: {
      name: 'NOUVELLE VISION',
      association: 'Association des Étudiants de Nikki (AEN)',
      section: 'AEN — Section Abomey-Calavi',
      // Slogan officiel : ne pas modifier.
      slogan: "Une vision pour la renaissance de l'AEN parce que nous ferons de l'AEN notre combat",
      // Devise présente sur le logo : ne pas modifier.
      motto: "Innover aujourd'hui, construire demain",
      // URL publique canonique. Laissez vide pour utiliser automatiquement
      // l'URL du site en cours (important : déployez d'abord sur Vercel).
      siteUrl: '',
      shareLead: "Je soutiens l'équipe NOUVELLE VISION !"
    },

    // Le logo NOUVELLE VISION est la référence principale et est toujours
    // dessiné tel quel, sans recadrage ni déformation. L'AEN reste facultatif
    // et n'est pas prioritaire dans les affiches.
    assets: {
      logoAen: 'assets/images/logo-aen.png',
      logoNv: 'assets/images/logo-nouvelle-vision.png'
    },

    theme: {
      // Nuances de vert issues du logo NOUVELLE VISION.
      green: '#0B6B35',
      greenDeep: '#01451F',
      greenBright: '#0F9B55',
      lightGreen: '#8FE0A6',
      paleGreen: '#EAF7EE',
      // Or du logo : accent très ponctuel uniquement, jamais dominant.
      gold: '#F3BD01',
      white: '#FFFFFF',
      ink: '#123B22'
    },

    roles: {
      bureau: 'Membre du bureau',
      soutien: "Je soutiens l'équipe"
    },

    // Liste des postes : ajoutez, retirez ou réordonnez librement les entrées.
    positions: [
      'Président(e)',
      'Vice-président(e)',
      'Secrétaire général(e)',
      'Secrétaire adjoint(e)',
      'Trésorier(ère)',
      'Trésorier(ère) adjoint(e)',
      'Responsable de la communication',
      'Responsable des affaires sociales',
      'Responsable de la formation',
      'Responsable du suivi académique',
      'Responsable des relations extérieures',
      'Responsable de la culture',
      'Responsable des sports et loisirs',
      'Responsable de l’informatique',
      'Responsable de la logistique',
      'Porte-parole'
    ],

    // Suggestions uniquement : le visiteur peut saisir une autre profession.
    professions: [
      'Étudiant(e)',
      'Enseignant(e)',
      'Entrepreneur(se)',
      'Développeur(se)',
      'Infirmier(ère)',
      'Commerçant(e)',
      'Agent de santé',
      'Juriste',
      'Ingénieur(e)',
      'Artiste',
      'Parent d’élève',
      'Alumnus de l’AEN'
    ]
  };

  global.NV_CONFIG = CONFIG;
})(window);
