// Thème anglais : barème, relecture automatique des fautes sûres, vérification des pièges.
// Le barème suit les usages des corrections de prépa (points-fautes retirés d'une note sur 20) ;
// il est indicatif : chaque correcteur a le sien, et le jury de Mines-Ponts note le thème sur 8.

export const FAULTS = [
  { id: 'omission', label: 'Omission', pts: 4, hint: 'mot, groupe ou phrase non traduit : la pire faute' },
  { id: 'nonsens', label: 'Non-sens', pts: 4, hint: 'phrase qui ne veut rien dire en anglais' },
  { id: 'contresens', label: 'Contresens', pts: 3, hint: 'sens opposé ou très éloigné du texte' },
  { id: 'fauxsens', label: 'Faux-sens', pts: 2, hint: 'mot mal choisi, faux ami' },
  { id: 'grammaire', label: 'Grammaire', pts: 3, hint: 'temps, accord, -s, structure, préposition' },
  { id: 'barbarisme', label: 'Barbarisme', pts: 3, hint: 'mot ou forme qui n’existe pas (*teached, *informations)' },
  { id: 'calque', label: 'Calque', pts: 1.5, hint: 'tournure française mot à mot' },
  { id: 'maldit', label: 'Mal dit', pts: 1, hint: 'maladresse, inexactitude, registre' },
  { id: 'orthographe', label: 'Orthographe', pts: 1, hint: 'faute d’orthographe, majuscule' },
];
export const FAULT = Object.fromEntries(FAULTS.map((f) => [f.id, f]));
export const BONUS = { id: 'trouvaille', label: 'Trouvaille', pts: -1, hint: 'tournure idiomatique bien trouvée (bonus, 3 au plus)' };

/** Type de faute du carnet d'erreurs correspondant. */
export const mistakeTypeOf = (k) => (['grammaire', 'orthographe', 'barbarisme'].includes(k) ? 'cours' : ['calque', 'maldit'].includes(k) ? 'redaction' : 'enonce');

export const countWords = (t) => (String(t || '').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []).length;

/** Apostrophes droites, guillemets simples, espaces simples. */
export const normEn = (t) => String(t || '').replace(/[’‘`´]/g, "'").replace(/[“”«»]/g, '"').replace(/\s+/g, ' ').trim();

/** Découpe en phrases (point, point d'interrogation, d'exclamation, point-virgule non compris). */
export function splitSentences(t) {
  const s = normEn(t);
  if (!s) return [];
  return (s.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || []).map((x) => x.trim()).filter(Boolean);
}

/**
 * Note sur 20 : on retire les points-fautes, ramenés à la longueur du texte
 * (environ 0,45 point par point-faute pour un texte de 180 mots).
 * faults : [{ kind }], frWords : nombre de mots du texte français.
 */
export function scoreOf(faults, frWords) {
  let pts = 0, bonus = 0;
  const by = {};
  for (const f of faults) {
    if (f.kind === 'trouvaille') { bonus++; continue; }
    pts += FAULT[f.kind]?.pts || 0;
    by[f.kind] = (by[f.kind] || 0) + 1;
  }
  bonus = Math.min(3, bonus);
  const k = 80 / Math.max(60, frWords || 180);
  const note20 = Math.round(Math.max(0, Math.min(20, 20 - pts * k + bonus * 0.5)) * 2) / 2;
  return { pts, bonus, by, note20, note8: Math.round(note20 * 0.4 * 2) / 2 };
}

// ------------------------------------------------------------------
// Relecture automatique : seulement des fautes presque toujours fausses (err) et des faux amis
// à vérifier (warn). Elle ne remplace pas la correction : elle attrape les erreurs que le jury
// relève chaque année.

const AUX = new Set(['does', 'did', 'will', 'would', 'can', 'could', 'should', 'might', 'must', 'may', 'to', 'let', 'make', 'makes', 'made', 'help', 'helps', 'see', 'saw', 'hear', 'heard', 'shall', "doesn't", "didn't", "won't", "can't", "couldn't", "wouldn't", "shouldn't", 'not']);
const DUR = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|a hundred|several|a few|many|some)';
const UNITS = '(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|decades?|centuries)';
const MISSPELL = {
  wich: 'which', whitch: 'which', appartment: 'apartment (ou flat)', appartement: 'apartment (ou flat)', goverment: 'government', governement: 'government',
  enviroment: 'environment', environement: 'environment', environnement: 'environment', developpement: 'development', developement: 'development', developped: 'developed',
  adress: 'address', exemple: 'example', exemples: 'examples', responsability: 'responsibility', independant: 'independent', litterature: 'literature',
  recieve: 'receive', recieved: 'received', beleive: 'believe', untill: 'until', sucess: 'success', succesful: 'successful', occured: 'occurred',
  begining: 'beginning', neccessary: 'necessary', necessery: 'necessary', comittee: 'committee', accomodation: 'accommodation', familly: 'family',
  professionnal: 'professional', personnal: 'personal', traditionnal: 'traditional', nationnal: 'national', internationnal: 'international', exercice: 'exercise',
  connexion: 'connection', confort: 'comfort', confortable: 'comfortable', carreer: 'career', mariage: 'marriage', ressource: 'resource', ressources: 'resources',
  langage: 'language', agressive: 'aggressive', caracter: 'character', caracteristic: 'characteristic', tomorow: 'tomorrow', tommorow: 'tomorrow',
  wether: 'whether', thier: 'their', definately: 'definitely', seperate: 'separate', theorical: 'theoretical', informatic: 'computing',
  teached: 'taught', thinked: 'thought', buyed: 'bought', catched: 'caught', choosed: 'chose', growed: 'grew', knowed: 'knew', drived: 'drove', falled: 'fell',
  bringed: 'brought', seeked: 'sought', speaked: 'spoke', writed: 'wrote', losed: 'lost', spended: 'spent', feeled: 'felt', meaned: 'meant', winned: 'won',
  throwed: 'threw', builded: 'built', sended: 'sent', payed: 'paid', taked: 'took', gived: 'gave', goed: 'went', becomed: 'became', begined: 'began', telled: 'told',
};
const UNCOUNT = ['informations', 'advices', 'knowledges', 'furnitures', 'equipments', 'homeworks', 'softwares', 'feedbacks', 'luggages', 'baggages'];
const LIST = ['people', 'students', 'children', 'cars', 'jobs', 'countries', 'workers', 'problems', 'things', 'years', 'women', 'men', 'cities', 'companies', 'pupils', 'doctors', 'teachers', 'books', 'friends'];
const PRON = ['i', 'you', 'we', 'they', 'he', 'she', 'it', 'who', 'which', 'that', 'people', 'still', 'often', 'also', 'really', 'sorely', 'badly', 'cruelly', 'seriously', 'clearly', 'obviously'];
const BASE = '(?:be|have|do|make|go|take|say|see|wait|explain|get|give|know|think|come|find|help|try|learn|read|speak|tell|write|leave|stay|become|keep|lose)';

const RULES = [
  { re: new RegExp(`\\bsince (?:the last )?${DUR} ${UNITS}\\b`, 'gi'), kind: 'grammaire', sev: 'err', msg: 'Since + durée : il faut for (since + point de départ : since 2019, since Monday).' },
  { re: new RegExp(`\\bthere (?:is|are|was|were) ${DUR} ${UNITS}\\b(?! (?:left|to go|of|in|until|before|between|remaining|ahead|a week|a year|per)\\b)`, 'gi'), kind: 'calque', sev: 'warn', msg: '« Il y a deux ans » : two years ago (prétérit), ou for two years selon le sens.' },
  { re: new RegExp(`\\b(?:has|have|'ve)\\s+(?:not\\s+|never\\s+|just\\s+)?(?:been|\\w+ed|left|gone|seen|done|made|taken|given|written|known|come|become|met|bought|sold|built|lost|won|found|begun|spent|said|told|read|heard|had|got|moved|started|retired)\\b[^.;!?]{0,30}\\b${DUR} ${UNITS} ago\\b`, 'gi'), kind: 'grammaire', sev: 'err', msg: 'Ago impose le prétérit (two years ago, he left), jamais le present perfect.' },
  { re: new RegExp(`\\bduring ${DUR} ${UNITS}\\b`, 'gi'), kind: 'grammaire', sev: 'warn', msg: 'Durée chiffrée : for two years (during + période nommée : during the war, during the summer).' },
  { re: new RegExp(`\\b(${UNCOUNT.join('|')})\\b`, 'gi'), kind: 'grammaire', sev: 'err', msg: (m) => `${m[1].toLowerCase().replace(/s$/, '')} est indénombrable : pas de -s (a piece of … pour en compter).` },
  { re: /\ban? (information|advice|furniture|research|homework|software|news|progress|luggage|equipment)(?=\s*(?:[.,;:!?)]|$)|\s(?:is|was|on|about|that|which|for|from)\b)/gi, kind: 'grammaire', sev: 'err', msg: (m) => `${m[1].toLowerCase()} est indénombrable : pas d’article a / an (a piece of ${m[1].toLowerCase()}).` },
  { re: /\b(?:the )?news (are|were)\b/gi, kind: 'grammaire', sev: 'err', msg: 'News est singulier : the news is / was.' },
  { re: /\bpeople (is|was|has)\b/gi, kind: 'grammaire', sev: 'err', msg: 'People est pluriel : people are / were / have.' },
  { re: /\b(he|she|it) (have|do|don't|are)\b/gi, kind: 'grammaire', sev: 'err', msg: '3e personne du singulier : he has, she does, it doesn’t, it is (le -s du présent).', skip: (prev) => AUX.has(prev) || prev === 'that' },
  { re: /\bdid(?:n't| not)?\s+([a-z]{2,}[^e\W]ed)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Après did (did not, did you…), la base verbale sans -ed.', skipMatch: (m) => /^(embed|shred)$/i.test(m[1]) },
  { re: /\b(do|does|can|could|will|would|should|must|might|may)(?:n't| not)? ([a-z]{2,}[^e\W]ed)\b(?! (by|to|in|with|for)\b)/gi, kind: 'grammaire', sev: 'warn', msg: 'Après un auxiliaire ou un modal : base verbale (will go, can work), sauf passif (will be used).', skipMatch: (m) => /^(embed|shred)$/i.test(m[2]) },
  { re: /\bmore (easy|cheap|big|small|fast|quick|young|old|strong|rich|poor|hard|long|short|large|high|low|great|late|early|near|safe|cold|hot|warm|nice|clean|close|busy|happy|heavy|weak|wide|deep|slow)(?![-\w])(?! (and|or)\b)/gi, kind: 'grammaire', sev: 'err', msg: (m) => `Adjectif court : comparatif en -er (${m[1].toLowerCase()} → ${comparative(m[1].toLowerCase())}).`, skip: (prev) => ['no', 'any', 'once', 'some', 'many', 'and'].includes(prev) },
  { re: /\b(more|less) good\b|\bmore well\b(?!-)|\bmore bad\b|\bgooder\b|\bbadder\b/gi, kind: 'barbarisme', sev: 'err', msg: 'Comparatifs irréguliers : good → better, bad → worse, well → better.' },
  { re: /\b(as|so) \w+ than\b/gi, kind: 'grammaire', sev: 'err', msg: 'Comparatif d’égalité : as … as (jamais as … than).' },
  { re: /\bvery (more|less|better|worse)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Très + comparatif : much / far / a lot + comparatif (much more, far better).' },
  { re: new RegExp(`\\b(much|less) (${LIST.join('|')})\\b`, 'gi'), kind: 'grammaire', sev: 'err', msg: (m) => `${m[2].toLowerCase()} est dénombrable : ${m[1].toLowerCase() === 'much' ? 'many' : 'fewer'} ${m[2].toLowerCase()}.` },
  { re: /\b(depend|depends|depended|depending) (of|from)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Depend ON.' },
  { re: /\bexplain(s|ed|ing)? (me|him|her|us|them)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Explain something TO somebody (explain it to me).' },
  { re: /\b(responsible|responsibility) of\b/gi, kind: 'grammaire', sev: 'err', msg: 'Responsible FOR.' },
  { re: /\binterested (by|for|about)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Interested IN.' },
  { re: /\bcapable to\b/gi, kind: 'grammaire', sev: 'err', msg: 'Capable OF + -ing (ou able to).' },
  { re: /\bparticipat(e|es|ed|ing) to\b/gi, kind: 'grammaire', sev: 'err', msg: 'Participate IN / take part in.' },
  { re: /\bmarried with\b(?! (children|kids|two|three|four|a family|young)\b)/gi, kind: 'grammaire', sev: 'err', msg: 'Married TO.' },
  { re: /\barriv(e|es|ed|ing) to\b/gi, kind: 'grammaire', sev: 'err', msg: 'Arrive IN (ville, pays) / AT (lieu précis), jamais arrive to.' },
  { re: /\blisten(s|ed|ing)? (the|a|my|his|her|their|our|music|him|me|them|us)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Listen TO.' },
  { re: /\benter(s|ed|ing)? (in|into) (the|a|his|her|their|our)\b/gi, kind: 'grammaire', sev: 'warn', msg: 'Enter a room / a school : sans préposition (enter into = entamer : enter into talks).' },
  { re: /\bdiscuss(es|ed|ing)? (about|of)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Discuss something (sans about).' },
  { re: /\b(lacks|lacked|lacking) of\b/gi, kind: 'grammaire', sev: 'err', msg: 'Le verbe lack est direct : they lack money (le nom : a lack of).' },
  { re: /\black of\b/gi, kind: 'grammaire', sev: 'err', msg: 'Le verbe lack est direct : they lack money (le nom : a lack of).', skip: (prev) => !PRON.includes(prev) },
  { re: /\bin the same time\b/gi, kind: 'calque', sev: 'err', msg: 'En même temps : at the same time.' },
  { re: /\bthe most of\b/gi, kind: 'grammaire', sev: 'err', msg: 'La plupart : most (most people) ou most of the + groupe précis.', skip: (prev) => /^mak/.test(prev) },
  { re: /\bwhose the\b/gi, kind: 'grammaire', sev: 'err', msg: 'Whose + nom sans article (the man whose car…).' },
  { re: /\bevery (\w+s)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Every + singulier (every pupil, every day).', skipMatch: (m) => /(ss|us|is|as|ous|ics|news|series|species|means)$/i.test(m[1]) || /^(times|this|its|his)$/i.test(m[1]) },
  { re: /\b(differents|importants|severals|numerouses|youngs|others (?=(people|countries|students|pupils|things|cities|ways|women|men|children)\b))/gi, kind: 'grammaire', sev: 'err', msg: 'Les adjectifs anglais sont invariables (different, important, other, several).' },
  { re: /\b(am|is|are|was|were) agree\b/gi, kind: 'grammaire', sev: 'err', msg: 'Agree est un verbe : I agree (jamais I am agree).' },
  { re: /\bit exists?\b/gi, kind: 'calque', sev: 'warn', msg: '« Il existe » : there is / there are.' },
  { re: /\ban other\b/gi, kind: 'orthographe', sev: 'err', msg: 'Another en un seul mot.' },
  { re: /\bthe (society|humanity) (is|has|was|must|can|should|will)\b/gi, kind: 'grammaire', sev: 'warn', msg: 'Notion générale : article zéro (Society is…, humanity has…).' },
  { re: /\bthe mankind\b/gi, kind: 'grammaire', sev: 'err', msg: 'Mankind : sans article.' },
  { re: /\bpolitic\b/gi, kind: 'barbarisme', sev: 'err', msg: 'La politique : politics (vie politique) ou policy (mesures).' },
  { re: /\bto (can|must|should)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Les modaux n’ont pas d’infinitif : to be able to, to have to.' },
  { re: /\b(want|wants|wanted) that (you|he|she|they|we|i|it|people|the|everyone|everybody)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Vouloir que : want somebody to do something (I want you to come).' },
  { re: /\b(made|make|makes|let|lets) (me|him|her|us|them|you|people) to\b/gi, kind: 'grammaire', sev: 'err', msg: 'Make / let + complément + base verbale, sans to (made me cry).' },
  { re: /\b(look|looking|looked|looks) forward to (see|meet|hear|work|go|come|visit|receive|read|talk|have|be|get|discuss|speak|welcome|travel|start|know)\b/gi, kind: 'grammaire', sev: 'err', msg: 'Look forward to + -ing (looking forward to seeing you).' },
  { re: new RegExp(`\\b(without|before|after|instead of|by) (to )?${BASE}\\b`, 'gi'), kind: 'grammaire', sev: 'err', msg: 'Après une préposition, le verbe prend -ing (without saying, before leaving).' },
  { re: /\b(\w+) \1\b/gi, kind: 'orthographe', sev: 'warn', msg: 'Mot répété.', skipMatch: (m) => /^(that|had|very|so|bye|ha|no|knock|is)$/i.test(m[1]) || /^\d+$/.test(m[1]) },
  // majuscules
  { re: / i(?=[ ',;:!?]|\.(?!e\.))/g, kind: 'orthographe', sev: 'err', msg: 'Le pronom I prend toujours une majuscule.' },
  { re: /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|september|october|november|december|french|english|american|british|european|german|spanish|italian|chinese|japanese|african|asian|parisian|parisians|londoners?)\b/g, kind: 'orthographe', sev: 'err', msg: 'Jours, mois, nationalités et langues prennent une majuscule en anglais.' },
  // faux amis (à vérifier selon le sens)
  { re: /\bactually\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? actually = en fait ; actuellement = currently, at present.' },
  { re: /\beventually\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? eventually = finalement ; éventuellement = possibly.' },
  { re: /\bassist(s|ed|ing)? (to|at)\b/gi, kind: 'fauxsens', sev: 'err', msg: 'Assister à : attend (assist = aider).' },
  { re: /\bpass(ed|es|ing)? (an|the|his|her|their|my|our|your) (exam|exams|examination|test)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? pass an exam = réussir ; passer un examen = take / sit an exam.' },
  { re: /\bdeceptions?\b|\bdeceived by the\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? deception = tromperie ; déception = disappointment.' },
  { re: /\bsensible\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? sensible = raisonnable ; sensible (fr) = sensitive.' },
  { re: /\b(formation|formations)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? une formation (études) = training, a course.' },
  { re: /\b(manifestation|manifestations)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? une manifestation (de rue) = a demonstration, a protest.' },
  { re: /\b(do|does|did|doing|done|have|has|had|find|found|complete|completed) (a|an|my|his|her|their|our|your) stage\b|\bstages? (in|at) (a|an|the) (company|bank|firm|lab|laboratory|hospital|business)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? un stage = an internship, a work placement (a stage = une étape, une scène).' },
  { re: /\blibrar(y|ies)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? library = bibliothèque ; librairie = bookshop.' },
  { re: /\bcontrol(s|led)? (the|his|her|their) (tickets?|passports?|identity|papers)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? contrôler des billets = check / inspect tickets.' },
  { re: /\bsympathic\b/gi, kind: 'barbarisme', sev: 'err', msg: 'Sympathique : nice, friendly (sympathetic = compatissant).' },
  { re: /\bsympathetic\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? sympathetic = compatissant ; sympathique = nice, friendly.' },
  { re: /\bprevent(s|ed)? (him|her|them|us|me|you|the) (that|of)\b/gi, kind: 'fauxsens', sev: 'warn', msg: 'Faux ami ? prevent = empêcher ; prévenir (avertir) = warn.' },
];

function comparative(a) {
  if (/y$/.test(a)) return a.replace(/y$/, 'ier');
  if (/e$/.test(a)) return `${a}r`;
  if (/^(big|hot|wet|fat|thin|sad)$/.test(a)) return `${a}${a.slice(-1)}er`;
  return `${a}er`;
}

/**
 * Relit un texte anglais : [{ start, end, text, kind, sev, msg }] triés par position.
 */
export function lint(raw) {
  const t = normEn(raw);
  const out = [];
  for (const r of RULES) {
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(t))) {
      if (!m[0]) { r.re.lastIndex++; continue; }
      const prev = (t.slice(Math.max(0, m.index - 14), m.index).match(/([\w']+)\s*$/) || [])[1]?.toLowerCase() || '';
      if (r.skip?.(prev) || r.skipMatch?.(m)) continue;
      let start = m.index, text = m[0];
      if (text.startsWith(' ')) { start++; text = text.slice(1); }
      out.push({ start, end: start + text.length, text, kind: r.kind, sev: r.sev, msg: typeof r.msg === 'function' ? r.msg(m) : r.msg });
    }
  }
  // fautes d'orthographe fréquentes
  const wre = /[A-Za-z]+/g;
  let w;
  while ((w = wre.exec(t))) {
    const fix = MISSPELL[w[0].toLowerCase()];
    if (fix) out.push({ start: w.index, end: w.index + w[0].length, text: w[0], kind: /ed$/.test(w[0].toLowerCase()) && /^[a-z]+$/.test(fix) && !/ed$/.test(fix) ? 'barbarisme' : 'orthographe', sev: 'err', msg: `Orthographe : ${fix}.` });
  }
  // « we » à tout va : le « on » français se rend plutôt par un passif ou un sujet précis
  const we = (t.match(/\bwe\b/gi) || []).length;
  if (we >= 4) out.push({ start: -1, end: -1, text: 'we', kind: 'calque', sev: 'warn', msg: `« We » apparaît ${we} fois : le jury reproche de traduire tous les « on » par we. Pense au passif (it is said, English is spoken) ou à un sujet précis (people, many).` });
  // une même faute signalée deux fois au même endroit : on garde la première
  out.sort((a, b) => a.start - b.start || b.end - a.end);
  return out.filter((x, i) => !out.slice(0, i).some((y) => y.start === x.start && y.start >= 0 && y.msg === x.msg) && !out.slice(0, i).some((y) => y.start >= 0 && x.start >= y.start && x.end <= y.end && y.sev === 'err' && x.kind === y.kind && y.msg !== x.msg && x.sev === 'warn'));
}

/**
 * Pièges d'un texte : { note, status: 'ok' | 'bad' | 'check' } pour la traduction donnée.
 * sentence : si l'on corrige phrase par phrase, on ne regarde que les pièges de cette phrase.
 */
export function checkNotes(notes, raw, sentence = null) {
  const t = normEn(raw);
  return notes.filter((n) => sentence == null || n.s === sentence).map((n) => {
    const hit = n.bad ? (t.match(n.bad) || [])[0] : null;
    const ok = n.ok && n.ok.test(t);
    return { note: n, status: hit ? 'bad' : ok ? 'ok' : 'check', hit: hit || null };
  });
}

/** Phrase du thème grammatical : bonne si une des formes attendues est reconnue. */
export function checkDrill(item, raw) {
  const t = normEn(raw).toLowerCase().replace(/[.!?"]+$/g, '').replace(/^["]+/, '').trim();
  return item.ok.some((re) => { re.lastIndex = 0; return re.test(t); });
}

/**
 * Essaie d'aligner les phrases de l'élève sur celles du texte français : renvoie un tableau de la
 * même longueur que fr (chaînes, éventuellement vides), ou null si le découpage ne correspond pas.
 */
export function alignSentences(frList, raw) {
  const mine = splitSentences(raw);
  return mine.length === frList.length ? mine : null;
}
