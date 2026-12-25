// Petits textes et tests partagés par plusieurs écrans. Ils sont ici, et pas dans un écran, pour que
// le démarrage n'ait pas à charger tout cet écran avec eux.
export const progName = (p) => `${p.num ? `Colle ${p.num}` : 'Programme'}`;
export const CLASS_SITE = { id: 'site', t: 'Site de la classe', u: 'https://mpsi2joffre.ovh/', sub: 'MPSI 2 Joffre' };
/** Matières qui ont une carte mentale (cours avec encadrés). */
export const hasMindMap = (ch) => ch && ch.subjectId !== 'anglais' && ch.cards.some((c) => c.auto);
