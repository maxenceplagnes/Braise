// Tableau périodique : les 118 éléments (numéro atomique, symbole, nom, masse molaire
// en g/mol, famille). Les masses entre crochets dans les tables (éléments sans isotope
// stable) sont données pour l'isotope le plus stable.
const RAW = `1 H Hydrogène 1.008 nm
2 He Hélium 4.003 ng
3 Li Lithium 6.94 al
4 Be Béryllium 9.012 ae
5 B Bore 10.81 md
6 C Carbone 12.011 nm
7 N Azote 14.007 nm
8 O Oxygène 15.999 nm
9 F Fluor 18.998 ha
10 Ne Néon 20.180 ng
11 Na Sodium 22.990 al
12 Mg Magnésium 24.305 ae
13 Al Aluminium 26.982 pt
14 Si Silicium 28.085 md
15 P Phosphore 30.974 nm
16 S Soufre 32.06 nm
17 Cl Chlore 35.45 ha
18 Ar Argon 39.948 ng
19 K Potassium 39.098 al
20 Ca Calcium 40.078 ae
21 Sc Scandium 44.956 tr
22 Ti Titane 47.867 tr
23 V Vanadium 50.942 tr
24 Cr Chrome 51.996 tr
25 Mn Manganèse 54.938 tr
26 Fe Fer 55.845 tr
27 Co Cobalt 58.933 tr
28 Ni Nickel 58.693 tr
29 Cu Cuivre 63.546 tr
30 Zn Zinc 65.38 tr
31 Ga Gallium 69.723 pt
32 Ge Germanium 72.630 md
33 As Arsenic 74.922 md
34 Se Sélénium 78.971 nm
35 Br Brome 79.904 ha
36 Kr Krypton 83.798 ng
37 Rb Rubidium 85.468 al
38 Sr Strontium 87.62 ae
39 Y Yttrium 88.906 tr
40 Zr Zirconium 91.224 tr
41 Nb Niobium 92.906 tr
42 Mo Molybdène 95.95 tr
43 Tc Technétium 98 tr
44 Ru Ruthénium 101.07 tr
45 Rh Rhodium 102.91 tr
46 Pd Palladium 106.42 tr
47 Ag Argent 107.87 tr
48 Cd Cadmium 112.41 tr
49 In Indium 114.82 pt
50 Sn Étain 118.71 pt
51 Sb Antimoine 121.76 md
52 Te Tellure 127.60 md
53 I Iode 126.90 ha
54 Xe Xénon 131.29 ng
55 Cs Césium 132.91 al
56 Ba Baryum 137.33 ae
57 La Lanthane 138.91 ln
58 Ce Cérium 140.12 ln
59 Pr Praséodyme 140.91 ln
60 Nd Néodyme 144.24 ln
61 Pm Prométhium 145 ln
62 Sm Samarium 150.36 ln
63 Eu Europium 151.96 ln
64 Gd Gadolinium 157.25 ln
65 Tb Terbium 158.93 ln
66 Dy Dysprosium 162.50 ln
67 Ho Holmium 164.93 ln
68 Er Erbium 167.26 ln
69 Tm Thulium 168.93 ln
70 Yb Ytterbium 173.05 ln
71 Lu Lutécium 174.97 ln
72 Hf Hafnium 178.49 tr
73 Ta Tantale 180.95 tr
74 W Tungstène 183.84 tr
75 Re Rhénium 186.21 tr
76 Os Osmium 190.23 tr
77 Ir Iridium 192.22 tr
78 Pt Platine 195.08 tr
79 Au Or 196.97 tr
80 Hg Mercure 200.59 tr
81 Tl Thallium 204.38 pt
82 Pb Plomb 207.2 pt
83 Bi Bismuth 208.98 pt
84 Po Polonium 209 pt
85 At Astate 210 ha
86 Rn Radon 222 ng
87 Fr Francium 223 al
88 Ra Radium 226 ae
89 Ac Actinium 227 ac
90 Th Thorium 232.04 ac
91 Pa Protactinium 231.04 ac
92 U Uranium 238.03 ac
93 Np Neptunium 237 ac
94 Pu Plutonium 244 ac
95 Am Américium 243 ac
96 Cm Curium 247 ac
97 Bk Berkélium 247 ac
98 Cf Californium 251 ac
99 Es Einsteinium 252 ac
100 Fm Fermium 257 ac
101 Md Mendélévium 258 ac
102 No Nobélium 259 ac
103 Lr Lawrencium 266 ac
104 Rf Rutherfordium 267 tr
105 Db Dubnium 268 tr
106 Sg Seaborgium 269 tr
107 Bh Bohrium 270 tr
108 Hs Hassium 277 tr
109 Mt Meitnérium 278 tr
110 Ds Darmstadtium 281 tr
111 Rg Roentgenium 282 tr
112 Cn Copernicium 285 tr
113 Nh Nihonium 286 pt
114 Fl Flérovium 289 pt
115 Mc Moscovium 290 pt
116 Lv Livermorium 293 pt
117 Ts Tennesse 294 ha
118 Og Oganesson 294 ng`;

/** Familles (couleurs dans le tableau). */
export const FAMILIES = [
  { id: 'al', name: 'Métaux alcalins', short: 'Alcalins', color: '#e8655a' },
  { id: 'ae', name: 'Métaux alcalino-terreux', short: 'Alcalino-terreux', color: '#f0a040' },
  { id: 'tr', name: 'Métaux de transition', short: 'Transition', color: '#d9b84a' },
  { id: 'pt', name: 'Métaux pauvres', short: 'Métaux pauvres', color: '#8fb85a' },
  { id: 'md', name: 'Métalloïdes', short: 'Métalloïdes', color: '#4fae8f' },
  { id: 'nm', name: 'Non-métaux', short: 'Non-métaux', color: '#4a9fd8' },
  { id: 'ha', name: 'Halogènes', short: 'Halogènes', color: '#7b7fe0' },
  { id: 'ng', name: 'Gaz nobles', short: 'Gaz nobles', color: '#b06ad6' },
  { id: 'ln', name: 'Lanthanides', short: 'Lanthanides', color: '#d670a8' },
  { id: 'ac', name: 'Actinides', short: 'Actinides', color: '#c9809a' },
];
export const FAMILY = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));

const ENDS = [2, 10, 18, 36, 54, 86, 118];
/** Place dans le tableau : période, colonne (1-18) ; f : rangée du bloc f (lanthanides, actinides). */
function place(z) {
  const period = ENDS.findIndex((e) => z <= e) + 1;
  const start = period === 1 ? 1 : ENDS[period - 2] + 1;
  const i = z - start + 1; // rang dans la période
  if (period === 1) return { period, group: z === 1 ? 1 : 18 };
  if (period <= 3) return { period, group: i <= 2 ? i : i + 10 };
  if (period <= 5) return { period, group: i };
  if (i <= 2) return { period, group: i };
  if (i <= 17) return { period, group: 3, f: i - 3 }; // 57-71, 89-103
  return { period, group: i - 14 };
}
const BLOCK = (p) => (p.f != null ? 'f' : p.group <= 2 ? 's' : p.group >= 13 ? 'p' : 'd');

export const ELEMENTS = RAW.split('\n').map((line) => {
  const [z, sym, name, mass, fam] = line.trim().split(/\s+/);
  const Z = Number(z);
  const p = place(Z);
  const el = { z: Z, sym, name, mass: Number(mass), fam, ...p };
  el.block = Z === 2 ? 's' : BLOCK(p);
  el.synthetic = Z === 43 || Z === 61 || Z >= 84; // aucun isotope stable
  return el;
});
export const BY_SYM = Object.fromEntries(ELEMENTS.map((e) => [e.sym, e]));
export const BY_Z = Object.fromEntries(ELEMENTS.map((e) => [e.z, e]));

// ------------------------------------------------------------ configuration électronique
const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
const CAP = { s: 2, p: 6, d: 10, f: 14 };
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n) => String(n).split('').map((d) => SUP[d]).join('');
/** Configurations réelles qui s'écartent de la règle de Klechkowski (états fondamentaux). */
const EXCEPTIONS = {
  24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 },
  41: { '5s': 1, '4d': 4 }, 42: { '5s': 1, '4d': 5 }, 44: { '5s': 1, '4d': 7 }, 45: { '5s': 1, '4d': 8 },
  46: { '5s': 0, '4d': 10 }, 47: { '5s': 1, '4d': 10 },
  57: { '4f': 0, '5d': 1 }, 58: { '4f': 1, '5d': 1 }, 64: { '4f': 7, '5d': 1 }, 78: { '6s': 1, '5d': 9 }, 79: { '6s': 1, '5d': 10 },
  89: { '5f': 0, '6d': 1 }, 90: { '5f': 0, '6d': 2 }, 91: { '5f': 2, '6d': 1 }, 92: { '5f': 3, '6d': 1 }, 93: { '5f': 4, '6d': 1 }, 96: { '5f': 7, '6d': 1 }, 103: { '5f': 14, '6d': 0, '7p': 1 },
};
/** Sous-couches remplies selon Klechkowski : [['1s', 2], …]. */
function klech(z) {
  const out = [];
  let left = z;
  for (const o of ORDER) {
    if (!left) break;
    const n = Math.min(CAP[o[1]], left);
    out.push([o, n]); left -= n;
  }
  return out;
}
const NOBLE = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
/**
 * Configuration de l'état fondamental, écrite dans l'ordre de Klechkowski.
 * { full, short (cœur de gaz noble), klech (si différente), exception, valence }
 */
export function electronConfig(z) {
  const rule = klech(z);
  const ex = EXCEPTIONS[z];
  let real = rule.map(([o, n]) => [o, n]);
  if (ex) {
    for (const [o, n] of Object.entries(ex)) {
      const i = real.findIndex((x) => x[0] === o);
      if (i >= 0) real[i][1] = n; else real.push([o, n]);
    }
    real = real.filter(([, n]) => n > 0).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  }
  const fmt = (l) => l.map(([o, n]) => `${o}${sup(n)}`).join(' ');
  const core = NOBLE.find(([n]) => n < z);
  const shortOf = (l) => {
    if (!core) return fmt(l);
    const coreLen = klech(core[0]).length;
    return `[${core[1]}] ${fmt(l.slice(coreLen))}`;
  };
  // électrons de valence : couche n la plus grande + sous-couche (n−1)d en cours de remplissage.
  // Bloc d à sous-couche d pleine et bloc f : pas de valeur (conventions variables).
  const nMax = Math.max(...real.map(([o]) => Number(o[0])));
  const p = BY_Z[z];
  let valence = real.filter(([o]) => Number(o[0]) === nMax).reduce((a, [, n]) => a + n, 0);
  if (p && p.block === 'd') {
    const d = real.filter(([o]) => o === `${nMax - 1}d`).reduce((a, [, n]) => a + n, 0);
    valence = d < 10 ? valence + d : null;
  }
  if (p && p.block === 'f') valence = null;
  return { full: fmt(real), short: shortOf(real), klech: ex ? shortOf(rule) : null, exception: !!ex, valence };
}

// ------------------------------------------------------------ portées et mémos
export const SCOPES = [
  { id: '18', name: '18 premiers', test: (e) => e.z <= 18 },
  { id: '36', name: '36 premiers', test: (e) => e.z <= 36 },
  { id: 'use', name: 'Usuels', test: (e) => e.z <= 36 || ['Rb', 'Sr', 'Ag', 'Cd', 'Sn', 'I', 'Xe', 'Cs', 'Ba', 'Pt', 'Au', 'Hg', 'Pb', 'U', 'Pd', 'Mo', 'Sb', 'Rn', 'Ra', 'W', 'Pu'].includes(e.sym) },
  { id: 'all', name: 'Tout', test: () => true },
];
export const scopeOf = (id) => SCOPES.find((s) => s.id === id) || SCOPES[1];

export const MNEMOS = [
  { label: 'Période 2', syms: ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'], text: 'LIli BÉbé Boit Chez Notre Oncle Fernand NÉnette' },
  { label: 'Période 3', syms: ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'], text: 'NApoléon ManGea ALlègrement SIx Poulets Sans CLaquer d’ARgent' },
  { label: 'Alcalins (colonne 1)', syms: ['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr'], text: 'LIsa NAgeait Kalmement, RuBen CaSsait des FRites' },
  { label: 'Halogènes (colonne 17)', syms: ['F', 'Cl', 'Br', 'I', 'At'], text: 'Fais CLaquer BRavement Inès ATtentive' },
];
/** À retenir sur les colonnes (programme de MPSI). */
export const COLUMN_FACTS = [
  { col: 1, text: 'Alcalins (sauf H) : un électron de valence ns¹, très réducteurs, donnent des ions M⁺.' },
  { col: 2, text: 'Alcalino-terreux : ns², donnent des ions M²⁺.' },
  { col: 17, text: 'Halogènes : ns² np⁵, très électronégatifs, donnent des ions X⁻ et des molécules X₂.' },
  { col: 18, text: 'Gaz nobles : couche de valence saturée (ns² np⁶, 1s² pour He), très peu réactifs.' },
];
