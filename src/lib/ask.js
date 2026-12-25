// Questions « es-tu sûr ? » aux couleurs d'Epsilon, à la place des fenêtres grises du navigateur.
// ask(texte, { yes, no, danger }, suite) : la suite n'est lancée que si l'on confirme.
// La première phrase (jusqu'au « ? ») sert de titre, le reste d'explication.
let current = null, tell = () => {};
export const watchAsk = (f) => { tell = f; f(current); return () => { tell = () => {}; }; };
export function answer(ok) { const a = current; if (!a) return; current = null; tell(null); a.done(ok); }
export function ask(text, { yes = 'Confirmer', no = 'Annuler', danger = false } = {}, then) {
  answer(false); // une seule question à la fois
  const i = text.indexOf('?') + 1;
  const p = new Promise((done) => { current = { title: i ? text.slice(0, i) : text, body: i ? text.slice(i).trim() : '', yes, no, danger, done }; });
  tell(current);
  return then ? p.then((ok) => { if (ok) then(); return ok; }) : p;
}
/** Suppression : bouton rouge. */
export const askDelete = (text, then, yes = 'Supprimer') => ask(text, { yes, danger: true }, then);
