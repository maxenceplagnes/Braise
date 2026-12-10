// Filet de sécurité : si un écran plante (donnée inattendue, mémoire saturée…), on affiche
// un message à la place de cet écran seulement. La navigation, les autres onglets et les
// données restent intacts.
import { Component } from 'preact';
import { noteError } from '../lib/errors.js';

export class Guard extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  // Changer d'adresse (même dans le même onglet) donne une nouvelle chance à l'écran.
  componentDidUpdate(prev) {
    if (this.state.error && prev.reset !== this.props.reset) this.setState({ error: null });
  }

  componentDidCatch(error) {
    noteError(error, this.props.name || 'écran');
    this.setState({ error });
  }

  render({ children, quiet = false }, { error }) {
    if (!error) return children;
    if (quiet) return null; // éléments secondaires (bulles, palettes) : on les masque simplement
    return (
      <div class="card guard-card" role="alert">
        <div style={{ fontSize: 34 }}>🧯</div>
        <h2>Cet écran a rencontré un problème</h2>
        <p class="small muted">Tes données ne sont pas touchées. Tu peux réessayer, ou revenir à l’accueil.</p>
        <div class="row" style={{ gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button class="btn primary" onClick={() => this.setState({ error: null })}>Réessayer</button>
          <a class="btn outline" href="#/" onClick={() => this.setState({ error: null })}>Accueil</a>
          <button class="btn ghost" onClick={() => location.reload()}>Recharger l’appli</button>
        </div>
        <details class="tiny faint" style={{ marginTop: 10 }}><summary>Détail technique</summary>{String(error?.message || error).slice(0, 300)}</details>
      </div>
    );
  }
}
