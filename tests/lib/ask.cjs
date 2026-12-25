// Répond « oui » aux fenêtres de confirmation d'Epsilon pendant tout le test.
const yes = () => { const go = () => document.querySelector('.ask-yes')?.click(); new MutationObserver(go).observe(document, { childList: true, subtree: true }); };
exports.accept = (p) => Promise.all([p.addInitScript(yes), p.evaluate(yes).catch(() => {})]);
