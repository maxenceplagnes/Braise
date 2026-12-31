// Culture générale : toutes les œuvres réunies. `x` : secondaire (elle n'arrive qu'après les principales).
import { CULTURE_DOC, CULTURE_THEMES } from './culture.js';
import { CULTURE_PLUS } from './culturePlus.js';
import { CULTURE_BONUS } from './cultureBonus.js';
import { CULTURE_SUBJECTS } from './cultureMap.js';
import { linkSubjects } from '../lib/culture.js';

const byTheme = (list) => list.sort((a, b) => a.th - b.th); // tri stable : fiches détaillées d'abord
export const MAIN = byTheme([...CULTURE_DOC, ...CULTURE_PLUS]);
export const BONUS = byTheme(CULTURE_BONUS.map((w) => ({ ...w, x: 1 })));
export const WORKS = [...MAIN, ...BONUS];
export const BY_ID = Object.fromEntries(WORKS.map((w) => [w.id, w]));
export const THEMES = CULTURE_THEMES;
export const LINKS = linkSubjects(WORKS, CULTURE_SUBJECTS);
