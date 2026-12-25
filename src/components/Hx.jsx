// Solde de HX (la monnaie de la boutique).
import { useStore } from '../lib/store.js';

export function Coin({ size = 18 }) {
  return <img class="coin" src="./hx-coin.png" alt="HX" width={size} height={size} />;
}

export function HxPill() {
  const balance = useStore((s) => s.hx.balance);
  return <a class="hx-pill" href="#/shop" title="Boutique"><Coin size={20} /> {balance}</a>;
}
