// Physique express : unités SI, dimensions, homogénéité, ordres de grandeur et
// constantes à connaître (programme de MPSI / PCSI). Les quiz sont des QCM à 4 choix.

/** Constantes. `v` : valeur affichée ; `m`/`e` : mantisse et exposant (pour fabriquer
 *  les mauvaises réponses) ; `must` : à connaître par cœur (sinon : à savoir reconnaître). */
export const CONSTANTS = [
  // universelles
  { id: 'c', cat: 'Constantes universelles', name: 'Vitesse de la lumière dans le vide', sym: 'c', v: '299\\,792\\,458', approx: '3{,}00\\times10^{8}', m: '3{,}00', e: 8, unit: '\\mathrm{m\\cdot s^{-1}}', must: true, note: 'Valeur exacte (elle définit le mètre).' },
  { id: 'h', cat: 'Constantes universelles', name: 'Constante de Planck', sym: 'h', v: '6{,}626\\times10^{-34}', m: '6{,}63', e: -34, unit: '\\mathrm{J\\cdot s}', must: true, note: '$E = h\\nu$ pour un photon.' },
  { id: 'G', cat: 'Constantes universelles', name: 'Constante de gravitation', sym: 'G', v: '6{,}674\\times10^{-11}', m: '6{,}67', e: -11, unit: '\\mathrm{N\\cdot m^{2}\\cdot kg^{-2}}', must: true },
  { id: 'kB', cat: 'Constantes universelles', name: 'Constante de Boltzmann', sym: 'k_B', v: '1{,}381\\times10^{-23}', m: '1{,}38', e: -23, unit: '\\mathrm{J\\cdot K^{-1}}', must: true, note: '$R = N_A k_B$.' },
  { id: 'NA', cat: 'Constantes universelles', name: 'Nombre d’Avogadro', sym: 'N_A', v: '6{,}022\\times10^{23}', m: '6{,}02', e: 23, unit: '\\mathrm{mol^{-1}}', must: true },
  { id: 'R', cat: 'Constantes universelles', name: 'Constante des gaz parfaits', sym: 'R', v: '8{,}314', approx: '8{,}31', unit: '\\mathrm{J\\cdot mol^{-1}\\cdot K^{-1}}', must: true, w: ['0{,}082', '8{,}31\\times10^{-3}', '6{,}02', '83{,}1'] },
  // électromagnétisme
  { id: 'e', cat: 'Électromagnétisme et atomes', name: 'Charge élémentaire', sym: 'e', v: '1{,}602\\times10^{-19}', m: '1{,}60', e: -19, unit: '\\mathrm{C}', must: true },
  { id: 'eps0', cat: 'Électromagnétisme et atomes', name: 'Permittivité du vide', sym: '\\varepsilon_0', v: '8{,}854\\times10^{-12}', m: '8{,}85', e: -12, unit: '\\mathrm{F\\cdot m^{-1}}', must: true, note: '$\\frac{1}{4\\pi\\varepsilon_0} \\approx 9\\times10^{9}\\ \\mathrm{SI}$.' },
  { id: 'mu0', cat: 'Électromagnétisme et atomes', name: 'Perméabilité du vide', sym: '\\mu_0', v: '4\\pi\\times10^{-7}\\approx1{,}257\\times10^{-6}', approx: '4\\pi\\times10^{-7}', unit: '\\mathrm{H\\cdot m^{-1}}', must: true, note: '$\\varepsilon_0\\mu_0 c^2 = 1$.', w: ['4\\pi\\times10^{-9}', '4\\pi\\times10^{7}', '2\\pi\\times10^{-7}', '8{,}85\\times10^{-12}'] },
  { id: 'k', cat: 'Électromagnétisme et atomes', name: 'Constante de Coulomb', sym: '\\frac{1}{4\\pi\\varepsilon_0}', v: '8{,}99\\times10^{9}', m: '9{,}0', e: 9, unit: '\\mathrm{N\\cdot m^{2}\\cdot C^{-2}}' },
  { id: 'me', cat: 'Électromagnétisme et atomes', name: 'Masse de l’électron', sym: 'm_e', v: '9{,}109\\times10^{-31}', m: '9{,}11', e: -31, unit: '\\mathrm{kg}', must: true },
  { id: 'mp', cat: 'Électromagnétisme et atomes', name: 'Masse du proton', sym: 'm_p', v: '1{,}673\\times10^{-27}', m: '1{,}67', e: -27, unit: '\\mathrm{kg}', must: true, note: 'Environ 1836 fois la masse de l’électron.' },
  { id: 'eV', cat: 'Électromagnétisme et atomes', name: 'Électron-volt', sym: '1\\ \\mathrm{eV}', v: '1{,}602\\times10^{-19}', m: '1{,}60', e: -19, unit: '\\mathrm{J}', must: true },
  { id: 'a0', cat: 'Électromagnétisme et atomes', name: 'Rayon de Bohr', sym: 'a_0', v: '5{,}29\\times10^{-11}', m: '5{,}29', e: -11, unit: '\\mathrm{m}' },
  { id: 'Ry', cat: 'Électromagnétisme et atomes', name: 'Énergie d’ionisation de l’hydrogène', sym: 'E_I', v: '13{,}6', approx: '13{,}6', unit: '\\mathrm{eV}', w: ['1{,}36', '136', '3{,}4', '0{,}54'] },
  { id: 'u', cat: 'Électromagnétisme et atomes', name: 'Unité de masse atomique', sym: 'u', v: '1{,}661\\times10^{-27}', m: '1{,}66', e: -27, unit: '\\mathrm{kg}' },
  // thermo et chimie
  { id: 'T0', cat: 'Thermodynamique et chimie', name: 'Zéro degré Celsius', sym: '0\\ \\mathrm{^\\circ C}', v: '273{,}15', approx: '273{,}15', unit: '\\mathrm{K}', must: true, w: ['-273{,}15', '373{,}15', '237{,}15', '293{,}15'] },
  { id: 'patm', cat: 'Thermodynamique et chimie', name: 'Pression atmosphérique normale', sym: 'P_\\text{atm}', v: '1{,}013\\times10^{5}', m: '1{,}013', e: 5, unit: '\\mathrm{Pa}', must: true, note: '$1\\ \\mathrm{bar} = 10^5\\ \\mathrm{Pa}$.' },
  { id: 'Vm', cat: 'Thermodynamique et chimie', name: 'Volume molaire d’un gaz parfait (0 °C, 1 atm)', sym: 'V_m', v: '22{,}4', approx: '22{,}4', unit: '\\mathrm{L\\cdot mol^{-1}}', must: true, note: '$24{,}0\\ \\mathrm{L/mol}$ à 20 °C.', w: ['2{,}24', '224', '8{,}31', '12{,}4'] },
  { id: 'F', cat: 'Thermodynamique et chimie', name: 'Constante de Faraday', sym: '\\mathcal{F}', v: '96\\,485', approx: '9{,}65\\times10^{4}', m: '9{,}65', e: 4, unit: '\\mathrm{C\\cdot mol^{-1}}', must: true, note: '$\\mathcal{F} = N_A e$.' },
  { id: 'nernst', cat: 'Thermodynamique et chimie', name: 'Facteur de Nernst à 25 °C', sym: '\\frac{RT}{\\mathcal{F}}\\ln 10', v: '0{,}059', approx: '0{,}059', unit: '\\mathrm{V}', must: true, w: ['0{,}59', '0{,}0059', '0{,}025', '1{,}23'] },
  { id: 'Ke', cat: 'Thermodynamique et chimie', name: 'Produit ionique de l’eau à 25 °C', sym: 'K_e', v: '10^{-14}', approx: '10^{-14}', unit: '\\text{(sans unité)}', must: true, w: ['10^{-7}', '10^{-12}', '10^{14}', '10^{-10}'] },
  { id: 'ceau', cat: 'Thermodynamique et chimie', name: 'Capacité thermique massique de l’eau liquide', sym: 'c_\\text{eau}', v: '4{,}18\\times10^{3}', m: '4{,}18', e: 3, unit: '\\mathrm{J\\cdot kg^{-1}\\cdot K^{-1}}', must: true },
  { id: 'rhoeau', cat: 'Thermodynamique et chimie', name: 'Masse volumique de l’eau', sym: '\\rho_\\text{eau}', v: '1{,}00\\times10^{3}', m: '1{,}00', e: 3, unit: '\\mathrm{kg\\cdot m^{-3}}', must: true },
  { id: 'sigma', cat: 'Thermodynamique et chimie', name: 'Constante de Stefan-Boltzmann', sym: '\\sigma', v: '5{,}67\\times10^{-8}', m: '5{,}67', e: -8, unit: '\\mathrm{W\\cdot m^{-2}\\cdot K^{-4}}' },
  { id: 'wien', cat: 'Thermodynamique et chimie', name: 'Constante de Wien', sym: '\\lambda_{\\max} T', v: '2{,}90\\times10^{-3}', m: '2{,}90', e: -3, unit: '\\mathrm{m\\cdot K}' },
  // terre et astro
  { id: 'g', cat: 'Terre et astronomie', name: 'Champ de pesanteur terrestre', sym: 'g', v: '9{,}81', approx: '9{,}81', unit: '\\mathrm{m\\cdot s^{-2}}', must: true, w: ['6{,}67', '1{,}62', '98{,}1', '0{,}981'] },
  { id: 'RT', cat: 'Terre et astronomie', name: 'Rayon de la Terre', sym: 'R_T', v: '6{,}37\\times10^{6}', m: '6{,}37', e: 6, unit: '\\mathrm{m}', must: true, note: 'Environ 6400 km.' },
  { id: 'MT', cat: 'Terre et astronomie', name: 'Masse de la Terre', sym: 'M_T', v: '5{,}97\\times10^{24}', m: '5{,}97', e: 24, unit: '\\mathrm{kg}', must: true },
  { id: 'MS', cat: 'Terre et astronomie', name: 'Masse du Soleil', sym: 'M_S', v: '1{,}99\\times10^{30}', m: '1{,}99', e: 30, unit: '\\mathrm{kg}' },
  { id: 'UA', cat: 'Terre et astronomie', name: 'Distance Terre-Soleil (unité astronomique)', sym: '1\\ \\mathrm{UA}', v: '1{,}50\\times10^{11}', m: '1{,}50', e: 11, unit: '\\mathrm{m}', must: true },
  { id: 'DTL', cat: 'Terre et astronomie', name: 'Distance Terre-Lune', sym: 'D_{TL}', v: '3{,}84\\times10^{8}', m: '3{,}84', e: 8, unit: '\\mathrm{m}' },
  { id: 'BT', cat: 'Terre et astronomie', name: 'Champ magnétique terrestre (en France)', sym: 'B_T', v: '5\\times10^{-5}', m: '5', e: -5, unit: '\\mathrm{T}', must: true },
];
export const CONST_CATS = [...new Set(CONSTANTS.map((c) => c.cat))];

const sci = (m, e) => (e === 0 ? m : `${m}\\times10^{${e}}`);
const $ = (t) => `$${t}$`;

function constQuestions() {
  const out = [];
  for (const c of CONSTANTS) {
    const ans = c.approx || (c.m ? sci(c.m, c.e) : c.v);
    const wrong = c.w || (() => {
      const others = CONSTANTS.filter((o) => o.m && o.id !== c.id && o.m !== c.m && !(o.unit === c.unit && o.e === c.e)).map((o) => o.m);
      const pickO = others[(c.id.length * 7) % others.length];
      return [sci(c.m, c.e + 1), sci(c.m, c.e - 1), sci(c.m, c.e + (c.e > 0 ? 3 : -3)), sci(c.m, c.e - (c.e > 0 ? 3 : -3)), sci(pickO, c.e)];
    })();
    out.push({ q: `${c.name} : $${c.sym} \\approx$`, a: $(`${ans}\\ ${c.unit}`), w: wrong.map((w) => $(`${w}\\ ${c.unit}`)), x: c.note || `$${c.sym} = ${c.v}\\ ${c.unit}$` });
    if (!c.unit.includes('sans')) {
      const units = [...new Set(CONSTANTS.filter((o) => o.unit !== c.unit && !o.unit.includes('sans')).map((o) => o.unit))];
      out.push(() => ({ q: `Unité SI de : ${c.name.toLowerCase()} ($${c.sym}$)`, a: $(c.unit), w: [...units].sort(() => Math.random() - 0.5).slice(0, 6).map($), x: `$${c.sym} = ${c.v}\\ ${c.unit}$` }));
    }
  }
  // dans l'autre sens : quelle constante vaut… ?
  const named = CONSTANTS.filter((c) => c.must && c.m);
  for (const c of named) {
    out.push(() => ({ q: `Quelle constante vaut $\\approx ${sci(c.m, c.e)}\\ ${c.unit}$ ?`, a: c.name, w: CONSTANTS.filter((o) => o.id !== c.id && !(o.unit === c.unit && o.e === c.e)).sort(() => Math.random() - 0.5).slice(0, 5).map((o) => o.name) }));
  }
  return out;
}

/** Grandeurs : unité SI, unité en unités de base, dimension. */
export const UNITS = [
  { g: 'Force', u: '\\mathrm{N}', base: '\\mathrm{kg\\cdot m\\cdot s^{-2}}', dim: '\\mathrm{M\\,L\\,T^{-2}}' },
  { g: 'Énergie', u: '\\mathrm{J}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-2}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-2}}' },
  { g: 'Puissance', u: '\\mathrm{W}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-3}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-3}}' },
  { g: 'Pression', u: '\\mathrm{Pa}', base: '\\mathrm{kg\\cdot m^{-1}\\cdot s^{-2}}', dim: '\\mathrm{M\\,L^{-1}\\,T^{-2}}' },
  { g: 'Charge électrique', u: '\\mathrm{C}', base: '\\mathrm{A\\cdot s}', dim: '\\mathrm{I\\,T}' },
  { g: 'Tension électrique', u: '\\mathrm{V}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-3}\\cdot A^{-1}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-3}\\,I^{-1}}' },
  { g: 'Résistance', u: '\\Omega', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-3}\\cdot A^{-2}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-3}\\,I^{-2}}' },
  { g: 'Capacité (condensateur)', u: '\\mathrm{F}', base: '\\mathrm{kg^{-1}\\cdot m^{-2}\\cdot s^{4}\\cdot A^{2}}', dim: '\\mathrm{M^{-1}\\,L^{-2}\\,T^{4}\\,I^{2}}' },
  { g: 'Inductance', u: '\\mathrm{H}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-2}\\cdot A^{-2}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-2}\\,I^{-2}}' },
  { g: 'Champ magnétique', u: '\\mathrm{T}', base: '\\mathrm{kg\\cdot s^{-2}\\cdot A^{-1}}', dim: '\\mathrm{M\\,T^{-2}\\,I^{-1}}' },
  { g: 'Flux magnétique', u: '\\mathrm{Wb}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-2}\\cdot A^{-1}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-2}\\,I^{-1}}' },
  { g: 'Fréquence', u: '\\mathrm{Hz}', base: '\\mathrm{s^{-1}}', dim: '\\mathrm{T^{-1}}' },
  { g: 'Champ électrique', u: '\\mathrm{V\\cdot m^{-1}}', base: '\\mathrm{kg\\cdot m\\cdot s^{-3}\\cdot A^{-1}}', dim: '\\mathrm{M\\,L\\,T^{-3}\\,I^{-1}}' },
  { g: 'Quantité de mouvement', u: '\\mathrm{kg\\cdot m\\cdot s^{-1}}', base: '\\mathrm{kg\\cdot m\\cdot s^{-1}}', dim: '\\mathrm{M\\,L\\,T^{-1}}' },
  { g: 'Moment cinétique', u: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-1}}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-1}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-1}}' },
  { g: 'Moment d’une force', u: '\\mathrm{N\\cdot m}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-2}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-2}}' },
  { g: 'Moment d’inertie', u: '\\mathrm{kg\\cdot m^{2}}', base: '\\mathrm{kg\\cdot m^{2}}', dim: '\\mathrm{M\\,L^{2}}' },
  { g: 'Raideur d’un ressort', u: '\\mathrm{N\\cdot m^{-1}}', base: '\\mathrm{kg\\cdot s^{-2}}', dim: '\\mathrm{M\\,T^{-2}}' },
  { g: 'Viscosité dynamique', u: '\\mathrm{Pa\\cdot s}', base: '\\mathrm{kg\\cdot m^{-1}\\cdot s^{-1}}', dim: '\\mathrm{M\\,L^{-1}\\,T^{-1}}' },
  { g: 'Masse volumique', u: '\\mathrm{kg\\cdot m^{-3}}', base: '\\mathrm{kg\\cdot m^{-3}}', dim: '\\mathrm{M\\,L^{-3}}' },
  { g: 'Vitesse angulaire', u: '\\mathrm{rad\\cdot s^{-1}}', base: '\\mathrm{s^{-1}}', dim: '\\mathrm{T^{-1}}' },
  { g: 'Capacité thermique massique', u: '\\mathrm{J\\cdot kg^{-1}\\cdot K^{-1}}', base: '\\mathrm{m^{2}\\cdot s^{-2}\\cdot K^{-1}}', dim: '\\mathrm{L^{2}\\,T^{-2}\\,\\Theta^{-1}}' },
  { g: 'Conductivité thermique', u: '\\mathrm{W\\cdot m^{-1}\\cdot K^{-1}}', base: '\\mathrm{kg\\cdot m\\cdot s^{-3}\\cdot K^{-1}}', dim: '\\mathrm{M\\,L\\,T^{-3}\\,\\Theta^{-1}}' },
  { g: 'Entropie', u: '\\mathrm{J\\cdot K^{-1}}', base: '\\mathrm{kg\\cdot m^{2}\\cdot s^{-2}\\cdot K^{-1}}', dim: '\\mathrm{M\\,L^{2}\\,T^{-2}\\,\\Theta^{-1}}' },
  { g: 'Concentration molaire', u: '\\mathrm{mol\\cdot m^{-3}}', base: '\\mathrm{mol\\cdot m^{-3}}', dim: '\\mathrm{N\\,L^{-3}}' },
  { g: 'Éclairement (puissance surfacique)', u: '\\mathrm{W\\cdot m^{-2}}', base: '\\mathrm{kg\\cdot s^{-3}}', dim: '\\mathrm{M\\,T^{-3}}' },
];
const rnd = (arr, n, not) => arr.filter((x) => x !== not).sort(() => Math.random() - 0.5).slice(0, n);
function unitQuestions() {
  const out = [];
  for (const u of UNITS) {
    const lc = u.g[0].toLowerCase() + u.g.slice(1);
    if (u.u !== u.base) out.push(() => ({ q: `Unité SI de la grandeur « ${lc} »`, a: $(u.u), w: rnd([...new Set(UNITS.filter((x) => x.base !== u.base).map((x) => x.u))], 6, u.u).map($) }));
    out.push(() => ({ q: `« ${u.g} » en unités de base du SI`, a: $(u.base), w: rnd([...new Set(UNITS.map((x) => x.base))], 6, u.base).map($), x: u.u !== u.base ? `$1\\ ${u.u} = 1\\ ${u.base}$` : undefined }));
    out.push(() => ({ q: `Dimension de la grandeur « ${lc} »`, a: $(u.dim), w: rnd([...new Set(UNITS.map((x) => x.dim))], 6, u.dim).map($) }));
  }
  return out;
}

/** Homogénéité : quelle expression a la bonne dimension ? */
export const HOMOG = [
  { q: 'Quelle expression a la dimension d’un temps ?', a: 'RC', w: ['R/C', 'RL', 'LC', '\\sqrt{R/L}'], x: '$\\tau = RC$ (circuit RC).' },
  { q: 'Quelle expression a la dimension d’un temps ?', a: 'L/R', w: ['LR', 'R/L', 'RC^2', 'L/C'], x: '$\\tau = L/R$ (circuit RL).' },
  { q: 'Quelle expression a la dimension d’un temps ?', a: '\\sqrt{LC}', w: ['LC', '\\sqrt{L/C}', 'L/C', '1/\\sqrt{LC}'], x: '$\\omega_0 = 1/\\sqrt{LC}$.' },
  { q: 'Quelle expression a la dimension d’un temps ?', a: '\\sqrt{\\ell/g}', w: ['\\sqrt{g/\\ell}', '\\ell/g', 'g\\ell', '\\sqrt{g\\ell}'], x: 'Pendule simple : $T_0 = 2\\pi\\sqrt{\\ell/g}$.' },
  { q: 'Quelle expression a la dimension d’un temps ?', a: '\\sqrt{m/k}', w: ['\\sqrt{k/m}', 'm/k', 'mk', 'k/m'], x: 'Oscillateur : $\\omega_0 = \\sqrt{k/m}$.' },
  { q: 'Quelle expression a la dimension d’une vitesse ?', a: '\\sqrt{gh}', w: ['gh', '\\sqrt{g/h}', 'g/h', 'h\\sqrt g'], x: 'Ondes en eau peu profonde, chute libre : $v = \\sqrt{2gh}$.' },
  { q: 'Quelle expression a la dimension d’une vitesse ?', a: '\\frac{1}{\\sqrt{\\varepsilon_0\\mu_0}}', w: ['\\sqrt{\\varepsilon_0\\mu_0}', '\\varepsilon_0\\mu_0', '\\frac{1}{\\varepsilon_0\\mu_0}', '\\sqrt{\\mu_0/\\varepsilon_0}'], x: '$c = 1/\\sqrt{\\varepsilon_0\\mu_0}$.' },
  { q: 'Quelle expression a la dimension d’une vitesse ?', a: '\\sqrt{T/\\mu}', w: ['T/\\mu', '\\sqrt{\\mu/T}', 'T\\mu', '\\mu/T'], x: 'Corde vibrante : $c = \\sqrt{T/\\mu}$ ($T$ tension, $\\mu$ masse linéique).' },
  { q: 'Quelle expression a la dimension d’une énergie ?', a: 'k_B T', w: ['k_B/T', 'RT/N_A^2', 'h/\\nu', 'k_B T^2'], x: 'Énergie thermique typique : $k_BT$.' },
  { q: 'Quelle expression a la dimension d’une énergie ?', a: 'h\\nu', w: ['h/\\nu', 'h\\lambda', 'hc\\lambda', '\\nu/h'], x: 'Énergie d’un photon : $E = h\\nu = hc/\\lambda$.' },
  { q: 'Quelle expression a la dimension d’une énergie ?', a: '\\frac{q^2}{4\\pi\\varepsilon_0 r}', w: ['\\frac{q^2}{4\\pi\\varepsilon_0 r^2}', '\\frac{q}{4\\pi\\varepsilon_0 r}', '\\frac{q^2 r}{4\\pi\\varepsilon_0}', 'q^2\\varepsilon_0 r'], x: 'Énergie potentielle électrostatique.' },
  { q: 'Quelle expression a la dimension d’une énergie ?', a: '\\frac{1}{2}LI^2', w: ['\\frac{1}{2}LI', '\\frac{1}{2}L^2I', '\\frac{1}{2}\\frac{I^2}{L}', 'RI'], x: 'Énergie stockée dans une bobine.' },
  { q: 'Quelle expression a la dimension d’une énergie ?', a: '\\frac{1}{2}CU^2', w: ['\\frac{1}{2}C^2U', '\\frac{1}{2}\\frac{U^2}{C}', 'CU', 'RCU'], x: 'Énergie stockée dans un condensateur.' },
  { q: 'Quelle expression a la dimension d’une puissance ?', a: 'RI^2', w: ['RI', 'R^2I', 'R/I^2', 'U/I'], x: 'Effet Joule : $P = RI^2 = UI$.' },
  { q: 'Quelle expression a la dimension d’une longueur ?', a: '\\frac{h}{mv}', w: ['\\frac{hm}{v}', 'hmv', '\\frac{mv}{h}', '\\frac{h}{m}'], x: 'Longueur d’onde de de Broglie.' },
  { q: 'Quelle expression a la dimension d’une longueur ?', a: '\\frac{v^2}{g}', w: ['\\frac{v}{g}', '\\frac{g}{v^2}', 'vg', '\\frac{v^2}{g^2}'], x: 'Ex. hauteur maximale $v_0^2/2g$.' },
  { q: 'Quelle expression a la dimension d’une longueur ?', a: '\\frac{GM}{c^2}', w: ['\\frac{GM}{c}', 'GMc^2', '\\frac{c^2}{GM}', '\\frac{G}{Mc^2}'], x: 'Rayon de Schwarzschild $2GM/c^2$.' },
  { q: 'Quelle expression a la dimension d’une pulsation ?', a: '\\frac{qB}{m}', w: ['\\frac{qm}{B}', 'qBm', '\\frac{m}{qB}', '\\frac{B}{qm}'], x: 'Pulsation cyclotron.' },
  { q: 'Quelle expression a la dimension d’une force ?', a: 'qvB', w: ['qv/B', 'qB/v', 'qE/v', 'qvB^2'], x: 'Force de Lorentz magnétique.' },
  { q: 'Quelle expression a la dimension d’une force ?', a: '\\frac{Gm_1m_2}{r^2}', w: ['\\frac{Gm_1m_2}{r}', 'Gm_1m_2r^2', '\\frac{Gm_1}{r^2}', '\\frac{G}{m_1m_2r^2}'], x: 'Gravitation universelle.' },
  { q: 'Quelle expression est sans dimension ?', a: '\\frac{\\rho v L}{\\eta}', w: ['\\frac{\\rho v}{\\eta L}', '\\rho v L\\eta', '\\frac{\\eta v L}{\\rho}', '\\frac{\\rho L}{\\eta v}'], x: 'Nombre de Reynolds.' },
  { q: 'Quelle expression est sans dimension ?', a: '\\frac{1}{R}\\sqrt{\\frac{L}{C}}', w: ['R\\sqrt{LC}', '\\frac{L}{RC^2}', 'RLC', '\\frac{1}{R}\\sqrt{LC}'], x: 'Facteur de qualité du RLC série.' },
  { q: 'Quelle expression est sans dimension ?', a: '\\frac{E_p}{k_BT}', w: ['E_p\\,k_BT', '\\frac{E_p}{k_B}', '\\frac{k_B}{E_pT}', 'E_pT'], x: 'Facteur de Boltzmann $e^{-E/k_BT}$.' },
  { q: 'Quelle expression a la dimension d’une tension ?', a: '\\frac{k_BT}{e}', w: ['k_BTe', '\\frac{e}{k_BT}', '\\frac{k_B}{eT}', 'k_BT'], x: 'Tension thermique ($\\approx 25$ mV à 300 K).' },
  { q: 'Quelle expression a la dimension d’une tension ?', a: 'L\\frac{di}{dt}', w: ['Li', 'L\\frac{dt}{di}', 'Li\\frac{di}{dt}', '\\frac{1}{L}\\frac{di}{dt}'], x: 'Tension aux bornes d’une bobine.' },
];

/** Ordres de grandeur. */
export const MAGNITUDES = [
  { q: 'Longueurs d’onde du visible', a: '400 à 800 nm', w: ['40 à 80 nm', '4 à 8 µm', '0,4 à 0,8 nm', '4 à 8 mm'] },
  { q: 'Vitesse du son dans l’air', a: '$340\\ \\mathrm{m/s}$', w: ['$34\\ \\mathrm{m/s}$', '$1500\\ \\mathrm{m/s}$', '$3400\\ \\mathrm{m/s}$', '$3\\times10^{5}\\ \\mathrm{m/s}$'] },
  { q: 'Vitesse du son dans l’eau', a: '$1500\\ \\mathrm{m/s}$', w: ['$340\\ \\mathrm{m/s}$', '$150\\ \\mathrm{m/s}$', '$15\\,000\\ \\mathrm{m/s}$', '$5000\\ \\mathrm{km/s}$'] },
  { q: 'Taille d’un atome', a: '$10^{-10}\\ \\mathrm{m}$', w: ['$10^{-15}\\ \\mathrm{m}$', '$10^{-6}\\ \\mathrm{m}$', '$10^{-8}\\ \\mathrm{m}$', '$10^{-13}\\ \\mathrm{m}$'] },
  { q: 'Taille d’un noyau atomique', a: '$10^{-15}\\ \\mathrm{m}$', w: ['$10^{-10}\\ \\mathrm{m}$', '$10^{-12}\\ \\mathrm{m}$', '$10^{-20}\\ \\mathrm{m}$', '$10^{-18}\\ \\mathrm{m}$'] },
  { q: 'Taille d’une cellule humaine', a: '$10\\ \\mathrm{\\mu m}$', w: ['$10\\ \\mathrm{nm}$', '$1\\ \\mathrm{mm}$', '$0{,}1\\ \\mathrm{nm}$', '$100\\ \\mathrm{\\mu m}$'] },
  { q: 'Puissance d’un réacteur nucléaire', a: '$1\\ \\mathrm{GW}$', w: ['$1\\ \\mathrm{MW}$', '$1\\ \\mathrm{TW}$', '$10\\ \\mathrm{kW}$', '$100\\ \\mathrm{GW}$'] },
  { q: 'Puissance d’une éolienne terrestre', a: '$2\\ \\mathrm{MW}$', w: ['$2\\ \\mathrm{kW}$', '$2\\ \\mathrm{GW}$', '$20\\ \\mathrm{W}$', '$200\\ \\mathrm{GW}$'] },
  { q: 'Puissance métabolique d’un humain au repos', a: '$100\\ \\mathrm{W}$', w: ['$1\\ \\mathrm{W}$', '$10\\ \\mathrm{kW}$', '$1\\ \\mathrm{MW}$', '$10\\ \\mathrm{mW}$'] },
  { q: 'Énergie d’un photon visible', a: '$2\\ \\mathrm{eV}$', w: ['$2\\ \\mathrm{keV}$', '$2\\ \\mathrm{MeV}$', '$0{,}02\\ \\mathrm{eV}$', '$200\\ \\mathrm{eV}$'] },
  { q: 'Énergie libérée par une fission d’uranium 235', a: '$200\\ \\mathrm{MeV}$', w: ['$2\\ \\mathrm{eV}$', '$200\\ \\mathrm{keV}$', '$20\\ \\mathrm{GeV}$', '$2\\ \\mathrm{MeV}$'] },
  { q: 'Énergie d’une liaison chimique covalente', a: 'quelques eV', w: ['quelques meV', 'quelques MeV', 'quelques keV', 'quelques GeV'] },
  { q: 'Champ magnétique d’un aimant d’IRM', a: '$1\\ \\mathrm{T}$', w: ['$1\\ \\mathrm{mT}$', '$5\\times10^{-5}\\ \\mathrm{T}$', '$100\\ \\mathrm{T}$', '$10^{4}\\ \\mathrm{T}$'] },
  { q: 'Champ magnétique d’un aimant de frigo', a: '$10\\ \\mathrm{mT}$', w: ['$10\\ \\mathrm{T}$', '$10\\ \\mathrm{nT}$', '$1\\ \\mathrm{kT}$', '$10^{-9}\\ \\mathrm{T}$'] },
  { q: 'Tension et fréquence du secteur en France', a: '230 V, 50 Hz', w: ['110 V, 60 Hz', '230 V, 60 Hz', '400 V, 50 kHz', '12 V, 50 Hz'] },
  { q: 'Température de surface du Soleil', a: '$5800\\ \\mathrm{K}$', w: ['$580\\ \\mathrm{K}$', '$58\\,000\\ \\mathrm{K}$', '$1{,}5\\times10^{7}\\ \\mathrm{K}$', '$300\\ \\mathrm{K}$'] },
  { q: 'Masse volumique de l’air (conditions usuelles)', a: '$1{,}2\\ \\mathrm{kg/m^3}$', w: ['$1000\\ \\mathrm{kg/m^3}$', '$12\\ \\mathrm{kg/m^3}$', '$0{,}012\\ \\mathrm{kg/m^3}$', '$120\\ \\mathrm{kg/m^3}$'] },
  { q: 'Masse volumique de l’acier', a: '$7800\\ \\mathrm{kg/m^3}$', w: ['$780\\ \\mathrm{kg/m^3}$', '$78\\,000\\ \\mathrm{kg/m^3}$', '$1000\\ \\mathrm{kg/m^3}$', '$2700\\ \\mathrm{kg/m^3}$'] },
  { q: 'Fréquences audibles par l’oreille humaine', a: '20 Hz à 20 kHz', w: ['2 Hz à 2 kHz', '200 Hz à 200 kHz', '20 kHz à 20 MHz', '20 mHz à 20 Hz'] },
  { q: 'Indice optique de l’eau', a: '$1{,}33$', w: ['$1{,}00$', '$1{,}5$', '$2{,}4$', '$0{,}75$'] },
  { q: 'Indice optique du verre', a: '$1{,}5$', w: ['$1{,}33$', '$1{,}0003$', '$2{,}4$', '$3{,}0$'] },
  { q: 'Longueur d’onde des rayons X', a: '$0{,}1\\ \\mathrm{nm}$', w: ['$100\\ \\mathrm{nm}$', '$1\\ \\mathrm{mm}$', '$1\\ \\mathrm{m}$', '$10^{-15}\\ \\mathrm{m}$'] },
  { q: 'Longueur d’onde d’un four micro-ondes (2,45 GHz)', a: '$12\\ \\mathrm{cm}$', w: ['$12\\ \\mathrm{\\mu m}$', '$12\\ \\mathrm{m}$', '$1{,}2\\ \\mathrm{mm}$', '$120\\ \\mathrm{m}$'] },
  { q: 'Viscosité dynamique de l’eau', a: '$10^{-3}\\ \\mathrm{Pa\\cdot s}$', w: ['$1\\ \\mathrm{Pa\\cdot s}$', '$10^{-5}\\ \\mathrm{Pa\\cdot s}$', '$10^{3}\\ \\mathrm{Pa\\cdot s}$', '$10^{-1}\\ \\mathrm{Pa\\cdot s}$'] },
  { q: 'Nombre de molécules dans 1 L d’eau', a: '$3\\times10^{25}$', w: ['$6\\times10^{23}$', '$3\\times10^{20}$', '$10^{30}$', '$3\\times10^{28}$'], x: '1 L d’eau = 55,5 mol.' },
  { q: 'Durée de vie de la Terre (âge)', a: '4,5 milliards d’années', w: ['4,5 millions d’années', '450 millions d’années', '13,8 milliards d’années', '45 milliards d’années'] },
  { q: 'Vitesse orbitale de la Terre autour du Soleil', a: '$30\\ \\mathrm{km/s}$', w: ['$30\\ \\mathrm{m/s}$', '$300\\ \\mathrm{km/s}$', '$3\\ \\mathrm{km/s}$', '$3000\\ \\mathrm{km/s}$'] },
  { q: 'Vitesse de libération sur Terre', a: '$11\\ \\mathrm{km/s}$', w: ['$1{,}1\\ \\mathrm{km/s}$', '$110\\ \\mathrm{km/s}$', '$340\\ \\mathrm{m/s}$', '$8\\ \\mathrm{m/s}$'] },
  { q: 'Altitude d’un satellite géostationnaire', a: '$36\\,000\\ \\mathrm{km}$', w: ['$400\\ \\mathrm{km}$', '$3600\\ \\mathrm{km}$', '$384\\,000\\ \\mathrm{km}$', '$36\\ \\mathrm{km}$'] },
  { q: 'Intensité du courant dans une lampe de bureau', a: '$0{,}1$ à $1\\ \\mathrm{A}$', w: ['$1$ à $10\\ \\mathrm{\\mu A}$', '$100\\ \\mathrm{A}$', '$10\\ \\mathrm{kA}$', '$1\\ \\mathrm{nA}$'] },
  { q: 'Intensité dans un éclair', a: '$30\\ \\mathrm{kA}$', w: ['$30\\ \\mathrm{A}$', '$30\\ \\mathrm{mA}$', '$30\\ \\mathrm{MA}$', '$3\\ \\mathrm{A}$'] },
  { q: 'Pression au fond d’une piscine de 10 m', a: '$2\\ \\mathrm{bar}$', w: ['$1\\ \\mathrm{bar}$', '$10\\ \\mathrm{bar}$', '$1{,}1\\ \\mathrm{bar}$', '$100\\ \\mathrm{bar}$'], x: '10 m d’eau ≈ 1 bar, plus la pression atmosphérique.' },
  { q: 'Libre parcours moyen d’une molécule d’air', a: '$0{,}1\\ \\mathrm{\\mu m}$', w: ['$0{,}1\\ \\mathrm{nm}$', '$1\\ \\mathrm{mm}$', '$1\\ \\mathrm{m}$', '$10^{-15}\\ \\mathrm{m}$'] },
  { q: 'Vitesse quadratique moyenne d’une molécule de l’air à 300 K', a: '$500\\ \\mathrm{m/s}$', w: ['$5\\ \\mathrm{m/s}$', '$50\\ \\mathrm{km/s}$', '$5\\ \\mathrm{mm/s}$', '$3\\times10^{8}\\ \\mathrm{m/s}$'] },
  { q: 'Vitesse de dérive des électrons dans un fil de cuivre', a: '$0{,}1\\ \\mathrm{mm/s}$', w: ['$3\\times10^{8}\\ \\mathrm{m/s}$', '$1\\ \\mathrm{km/s}$', '$340\\ \\mathrm{m/s}$', '$10\\ \\mathrm{m/s}$'] },
];

export const PHYS_BANKS = {
  units: unitQuestions(),
  homog: HOMOG.map((h) => ({ ...h, a: $(h.a), w: h.w.map($) })),
  magn: MAGNITUDES,
  consts: constQuestions(),
};

export const PHYS_QUIZZES = [
  { id: 'units', name: 'Unités SI', icon: 'N', desc: 'Unités, unités de base, dimensions' },
  { id: 'homog', name: 'Homogénéité', icon: '[ ]', desc: 'Quelle formule a la bonne dimension ?' },
  { id: 'magn', name: 'Ordres de grandeur', icon: '~', desc: 'Longueurs, énergies, puissances…' },
  { id: 'consts', name: 'Constantes', icon: 'ℏ', desc: 'Valeurs et unités à connaître' },
];
