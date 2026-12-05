// Planning de la classe (MPSI 2, année 2026-2027) : colloscope du 1er semestre,
// calendrier des DS, vacances et jours fériés. Ce sont les documents distribués
// en classe ; rien sur les élèves (la liste des groupes reste chez toi : tu
// choisis seulement ton numéro de groupe dans l'appli).

export const SCHOOL_YEAR = { from: '2026-09-01', to: '2027-07-04', label: '2026-2027' };

/** Colloscope du 1er semestre, tel que sur le PDF (le groupe 1 est un groupe « fantôme », vide). */
export const COLLOSCOPE_S1 = {
  id: 'mpsi2-s1',
  label: 'Colloscope MPSI 2 · 1er semestre',
  builtin: true,
  ghost: [1],
  weeks: [[1, '2026-09-14'], [2, '2026-09-21'], [3, '2026-09-28'], [4, '2026-10-05'], [5, '2026-10-12'], [6, '2026-11-02'], [7, '2026-11-09'], [8, '2026-11-16'], [9, '2026-11-23'], [10, '2026-11-30'], [11, '2026-12-07'], [12, '2026-12-14'], [13, '2027-01-04'], [14, '2027-01-11'], [15, '2027-01-18'], [16, '2027-01-25']],
  // [colleur, jour, heure, salle] de maths | de physique ou d’anglais | groupes semaine par semaine
  rows: [
    [["PONTIER G", "lundi", "15h-16h", "P16"], ["FIOR N", "jeudi", "16h-17h", "I2"], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2]],
    [["CUVILLIER O", "mercredi", "18h-19h", "P16"], ["BERGON D", "vendredi", "17h-18h", "P102"], [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3]],
    [["BALDARE A", "mardi", "18h-19h", "E110"], ["MERCER D", "jeudi", "16h-17h", "C102"], [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4]],
    [["BERNARD S", "mardi", "18h-19h", "A306"], ["DUBOSCQ T", "vendredi", "16h-17h", "P9"], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5]],
    [["PONTIER G", "lundi", "16h-17h", "P16"], ["FIOR N", "jeudi", "17h-18h", "I2"], [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6]],
    [["CATHALA M", "jeudi", "17h-18h", "P118"], ["PRUJA P", "mardi", "17h-18h", "P119"], [6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7]],
    [["BALDARE A", "mardi", "17h-18h", "E110"], ["ALEXIS M-C", "vendredi", "16h-17h", "E105"], [7, 8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8]],
    [["BERNARD F", "jeudi", "18h-19h", "P15"], ["RAVET P", "mercredi", "17h-18h", "P209"], [8, 9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
    [["PONTIER G", "lundi", "17h-18h", "P16"], ["FIOR N", "jeudi", "18h-19h", "I2"], [9, 10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    [["MARIGNY D", "jeudi", "18h-19h", "E107"], ["PRUJA P", "mardi", "18h-19h", "P119"], [10, 11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    [["BONDIL R", "mercredi", "17h-18h", "P104"], ["MERCER D", "jeudi", "17h-18h", "C102"], [11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
    [["DEMANGE B", "lundi", "16h-17h", "P9"], ["RAVET P", "mercredi", "18h-19h", "P209"], [12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]],
    [["MONTEALEGRE P", "lundi", "18h-19h", "A302"], ["ALEXIS M-C", "vendredi", "17h-18h", "E105"], [13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]],
    [["MARINO A", "mardi", "16h-17h", "P101"], ["PRUJA P", "jeudi", "16h-17h", "P119"], [14, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1]],
    [null, ["Soutien", "mercredi", "?", ""], [0, 0, 0, 6, 7, 8, 9, 10, 11, 12, 13, 14, 2, 3, 4, 5]],
  ],
};

/** Matière des colleurs « de droite » sur le colloscope (vert : physique, bleu : langue). */
export const TEACHER_SUBJECTS = {
  BERGON: 'physique', DUBOSCQ: 'physique', PRUJA: 'physique', RAVET: 'physique',
  FIOR: 'anglais', MERCER: 'anglais', ALEXIS: 'anglais',
};

/** Semaines de colles (numéros e-colle) et leur lundi, 2e semestre compris. */
export const ECOLLE_WEEKS = [
  [1, '2026-09-14'], [2, '2026-09-21'], [3, '2026-09-28'], [4, '2026-10-05'], [5, '2026-10-12'],
  [6, '2026-11-02'], [7, '2026-11-09'], [8, '2026-11-16'], [9, '2026-11-23'], [10, '2026-11-30'],
  [11, '2026-12-07'], [12, '2026-12-14'], [13, '2027-01-04'], [14, '2027-01-11'], [15, '2027-01-18'],
  [16, '2027-01-25'], [17, '2027-02-01'], [18, '2027-02-22'], [19, '2027-03-01'], [20, '2027-03-08'],
  [21, '2027-03-15'], [22, '2027-03-22'], [23, '2027-03-29'], [24, '2027-04-19'], [25, '2027-04-26'],
  [26, '2027-05-03'], [27, '2027-05-10'], [28, '2027-05-17'], [29, '2027-05-24'], [30, '2027-05-31'],
  [31, '2027-06-07'], [32, '2027-06-14'], [33, '2027-06-21'], [34, '2027-06-28'],
];

export const VACATIONS = [
  { name: 'Vacances de la Toussaint', emoji: '🍂', from: '2026-10-17', to: '2026-11-01' },
  { name: 'Vacances de Noël', emoji: '🎄', from: '2026-12-19', to: '2027-01-03' },
  { name: 'Vacances d’hiver', emoji: '⛷️', from: '2027-02-06', to: '2027-02-21' },
  { name: 'Vacances de printemps', emoji: '🌷', from: '2027-04-03', to: '2027-04-18' },
  { name: 'Vacances d’été', emoji: '☀️', from: '2027-07-03', to: '2027-08-31' },
];

export const HOLIDAYS = [
  ['2026-11-11', 'Armistice (férié)'],
  ['2027-03-29', 'Lundi de Pâques (férié)'],
  ['2027-05-06', 'Ascension (férié)'],
  ['2027-05-07', 'Pont de l’Ascension'],
  ['2027-05-17', 'Lundi de Pentecôte (férié)'],
];

/**
 * Planning des DS 2026-2027 (samedi matin sauf mention). `check` : date à vérifier
 * (sur la feuille, le jour ne tombe pas un samedi).
 */
export const DS_LIST = [
  ['2026-09-19', '08:00', '10:00', 'maths'],
  ['2026-09-26', '08:00', '10:00', 'francais'],
  ['2026-10-03', '08:00', '12:00', 'physique'],
  ['2026-10-10', '08:00', '11:00', 'maths'],
  ['2026-11-07', '08:00', '12:00', 'physique'],
  ['2026-11-14', '08:00', '12:00', 'maths'],
  ['2026-11-21', '08:00', '12:00', 'francais'],
  ['2026-11-28', '08:00', '12:00', 'physique'],
  ['2026-12-04', '08:00', '12:00', 'maths', 'La feuille indique « 4 décembre », qui tombe un vendredi : c’est peut-être le samedi 5.'],
  ['2026-12-12', '08:00', '11:00', 'anglais'],
  ['2027-01-09', '08:00', '12:00', 'physique'],
  ['2027-01-16', '08:00', '12:00', 'maths'],
  ['2027-01-23', '08:00', '12:00', 'francais'],
  ['2027-01-30', '08:00', '12:00', 'physique', 'Dernier DS du 1er semestre.'],
  ['2027-03-06', '08:00', '12:00', 'maths'],
  ['2027-03-13', '08:00', '12:00', 'francais'],
  ['2027-03-20', '08:00', '12:00', 'physique'],
  ['2027-03-27', '08:00', '12:00', 'maths'],
  ['2027-04-24', '08:00', '12:00', 'physique'],
  ['2027-05-22', '08:00', '12:00', 'francais'],
  ['2027-05-23', '08:00', '12:00', 'physique', 'La feuille indique « 23 mai », qui tombe un dimanche : date à vérifier.'],
  ['2027-05-30', '08:00', '12:00', 'maths', 'La feuille indique « 30 mai », qui tombe un dimanche : date à vérifier.'],
  ['2027-06-05', '08:00', '12:00', 'anglais'],
].map(([date, start, end, subject, check]) => ({ date, start, end, subject, check: check || null }));

/** Autres repères du calendrier des DS (journées entières). */
export const SCHOOL_DAYS = [
  ['2027-01-30', 'Fin du 1er semestre'],
  ['2027-05-03', '« Marguerite » : 4 DS'],
  ['2027-05-04', '« Marguerite » : 4 DS'],
  ['2027-05-05', '« Marguerite » : 4 DS'],
  ['2027-06-21', 'Oraux blancs'],
  ['2027-06-22', 'Oraux blancs'],
  ['2027-06-23', 'Oraux blancs'],
  ['2027-06-28', 'Fin des cours'],
];

/** Remarques de la semaine (lundi → texte). */
export const WEEK_NOTES = {
  '2026-10-05': 'DS d’anglais dans la semaine (date à préciser).',
  '2027-02-22': 'DS d’anglais dans la semaine (date à préciser). Pas de DS samedi.',
  '2027-05-10': 'DS de maths dans la semaine (date à préciser).',
  '2027-06-14': 'DS de maths dans la semaine (date à préciser).',
  '2026-09-07': 'Pas de DS samedi.',
  '2027-04-26': 'Pas de DS samedi 1er mai.',
  '2027-06-07': 'Pas de DS samedi.',
};
