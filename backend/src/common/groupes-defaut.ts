/** Groupes créés à l'inscription d'une garderie (âge max exclu : à 18 mois, l'enfant passe aux Petits Pas). */
export const GROUPES_PAR_DEFAUT = [
  {
    nom: 'Pouponnière',
    trancheAge: '0 à 18 mois',
    ageMinMois: 0,
    ageMaxMois: 18,
    couleur: '#e0607e',
    description: [
      'Environnement sécurisant et affectueux',
      'Soins individualisés (sommeil, repas, hygiène)',
      'Stimulation sensorielle douce (musique, textures)',
      'Encouragement à la motricité libre',
      "Développement du lien d'attachement",
    ],
  },
  {
    nom: 'Petits Pas',
    trancheAge: '18 mois à 2 ans',
    ageMinMois: 18,
    ageMaxMois: 24,
    couleur: '#2bb5a0',
    description: [
      "Début de l'autonomie et développement du langage",
      'Activités de motricité globale (danse, jeux moteurs)',
      'Routines simples et jeux symboliques',
      'Socialisation progressive en petit groupe',
      "Exploration active de l'environnement",
    ],
  },
  {
    nom: 'Explorateurs',
    trancheAge: '2 à 4 ans',
    ageMinMois: 24,
    ageMaxMois: 48,
    couleur: '#2a9bd6',
    description: [
      "Apprentissages par le jeu et l'exploration",
      'Développement de la motricité fine et du langage',
      'Activités créatives (bricolage, peinture, pâte à modeler)',
      'Initiation aux chiffres, lettres, couleurs et formes',
      'Renforcement des habiletés sociales',
    ],
  },
  {
    nom: 'Pré-scolaires',
    trancheAge: '4 à 5 ans',
    ageMinMois: 48,
    ageMaxMois: 72,
    couleur: '#4f9d69',
    description: [
      "Préparation à l'école par des activités éducatives",
      'Travail sur l’autonomie, la concentration et les règles de groupe',
      'Développement du langage, du raisonnement et de la créativité',
      'Projets thématiques et jeux de rôle',
      "Apprentissages préalables à la lecture, l'écriture et les mathématiques",
    ],
  },
];
