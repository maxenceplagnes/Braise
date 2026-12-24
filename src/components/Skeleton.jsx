/** Forme de la page pendant qu'elle se charge, à la place d'un rond qui tourne. `kind` : page, list, chat, card. */
export function Skeleton({ kind = 'page', n = 3 }) {
  const row = (i) => <div class="sk-row" key={i}><i class="sk sk-ic" /><span><i class="sk" style={{ width: `${62 - (i % 3) * 12}%` }} /><i class="sk thin" style={{ width: `${40 + (i % 2) * 18}%` }} /></span></div>;
  const list = <div class="card sk-card">{Array.from({ length: n }, (_, i) => row(i))}</div>;
  return (
    <div class={`skel skel-${kind}`} role="status" aria-label="Chargement">
      {kind === 'page' && <><i class="sk thin" style={{ width: '26%' }} /><i class="sk big" style={{ width: '58%' }} /><i class="sk bar" />{list}<div class="sk-two"><i class="sk tile" /><i class="sk tile" /></div>{list}</>}
      {kind === 'list' && list}
      {kind === 'card' && <div class="card sk-card"><i class="sk" style={{ width: '52%' }} /><i class="sk thin" style={{ width: '82%' }} /><i class="sk thin" style={{ width: '66%' }} /></div>}
      {kind === 'chat' && [44, 62, 38, 70, 52].map((w, i) => <i class={`sk bubble ${i % 3 === 1 ? 'me' : ''}`} style={{ width: `${w}%` }} />)}
    </div>
  );
}
