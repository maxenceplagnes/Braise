// Petits graphiques SVG sans dépendance : colonnes, courbe, barres segmentées.
// Règles : marques fines, coins arrondis côté données, grille en filets discrets,
// survol = info-bulle, et un tableau des données toujours accessible.
import { useEffect, useRef, useState } from 'preact/hooks';

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function Tooltip({ tip }) {
  if (!tip) return null;
  return (
    <div class="viz-tip" style={{ left: tip.x, top: tip.y }}>
      <b>{tip.value}</b>
      <span>{tip.label}</span>
    </div>
  );
}

/** Colonnes (une seule série). data : [{ label, value, tip }] */
export function ColumnChart({ data, height = 150, unit = '', axisEvery = 7 }) {
  const [ref, W] = useWidth();
  const [tip, setTip] = useState(null);
  const padL = 28, padB = 20, padT = 14;
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const n = data.length || 1;
  const slot = Math.max(1, (W - padL) / n);
  const bw = Math.min(24, Math.max(2, slot - 2));
  const ih = height - padB - padT;
  const y = (v) => padT + ih - (v / max) * ih;
  const ticks = [0, max / 2, max];
  const iMax = data.reduce((b, d, i) => (d.value > (data[b]?.value ?? -1) ? i : b), 0);
  return (
    <div class="viz" ref={ref} onPointerLeave={() => setTip(null)}>
      {W > 0 && (
        <svg width={W} height={height} role="img" aria-label="Graphique en colonnes">
          {ticks.map((t) => (
            <g>
              <line x1={padL} x2={W} y1={y(t)} y2={y(t)} class="viz-grid" />
              <text x={padL - 6} y={y(t) + 4} class="viz-tick" text-anchor="end">{Math.round(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = padL + i * slot + (slot - bw) / 2;
            const h = Math.max(0, y(0) - y(d.value));
            const r = Math.min(4, bw / 2, h);
            const top = y(d.value);
            return (
              <g>
                {d.value > 0 && (
                  <path class={`viz-bar ${tip?.i === i ? 'hot' : ''}`} d={`M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${y(0)} Z`} />
                )}
                {i === iMax && d.value > 0 && <text x={x + bw / 2} y={top - 4} class="viz-val" text-anchor="middle">{d.value}</text>}
                {(i % axisEvery === (n - 1) % axisEvery) && <text x={x + bw / 2} y={height - 5} class="viz-tick" text-anchor="middle">{d.short}</text>}
                <rect x={padL + i * slot} y={padT} width={slot} height={ih} fill="transparent" tabindex="0"
                  onPointerEnter={() => setTip({ i, x: Math.min(W - 70, Math.max(70, x + bw / 2)), y: Math.max(0, top - 8), value: `${d.value}${unit}`, label: d.tip || d.label })}
                  onFocus={() => setTip({ i, x: Math.min(W - 70, Math.max(70, x + bw / 2)), y: Math.max(0, top - 8), value: `${d.value}${unit}`, label: d.tip || d.label })} />
              </g>
            );
          })}
          <line x1={padL} x2={W} y1={y(0)} y2={y(0)} class="viz-axis" />
        </svg>
      )}
      <Tooltip tip={tip} />
    </div>
  );
}

/** Courbe 0–100 % avec trous (null), réticule qui s'aimante au point le plus proche. */
export function LineChart({ data, height = 150 }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState(null);
  const padL = 34, padB = 20, padT = 14, padR = 34;
  const n = data.length;
  const ih = height - padB - padT;
  const x = (i) => padL + (n <= 1 ? 0 : (i / (n - 1)) * (W - padL - padR));
  const y = (v) => padT + ih - (v / 100) * ih;
  const segs = [];
  let cur = [];
  data.forEach((d, i) => { if (d.value == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(i); });
  if (cur.length) segs.push(cur);
  const lastIdx = (() => { for (let i = n - 1; i >= 0; i--) if (data[i].value != null) return i; return -1; })();
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    let best = null, bd = Infinity;
    data.forEach((d, i) => { if (d.value != null && Math.abs(x(i) - px) < bd) { bd = Math.abs(x(i) - px); best = i; } });
    setHover(best);
  };
  return (
    <div class="viz" ref={ref} onPointerLeave={() => setHover(null)}>
      {W > 0 && (
        <svg width={W} height={height} role="img" aria-label="Courbe du taux de réussite" onPointerMove={onMove} onPointerDown={onMove}>
          {[0, 50, 100].map((t) => (
            <g>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} class="viz-grid" />
              <text x={padL - 6} y={y(t) + 4} class="viz-tick" text-anchor="end">{t} %</text>
            </g>
          ))}
          {segs.map((sg) => (
            <>
              {sg.length > 1 && <path class="viz-area" d={`M${x(sg[0])},${y(0)} ${sg.map((i) => `L${x(i)},${y(data[i].value)}`).join(' ')} L${x(sg[sg.length - 1])},${y(0)} Z`} />}
              <path class="viz-line" d={sg.map((i, k) => `${k ? 'L' : 'M'}${x(i)},${y(data[i].value)}`).join(' ')} />
            </>
          ))}
          {data.map((d, i) => (i % 7 === (n - 1) % 7) && <text x={x(i)} y={height - 5} class="viz-tick" text-anchor="middle">{d.short}</text>)}
          {lastIdx >= 0 && (
            <>
              <circle cx={x(lastIdx)} cy={y(data[lastIdx].value)} r="4.5" class="viz-dot" />
              <text x={x(lastIdx) + 8} y={y(data[lastIdx].value) + 4} class="viz-val">{Math.round(data[lastIdx].value)} %</text>
            </>
          )}
          {hover != null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={padT} y2={y(0)} class="viz-cross" />
              <circle cx={x(hover)} cy={y(data[hover].value)} r="4.5" class="viz-dot" />
            </>
          )}
        </svg>
      )}
      {hover != null && <Tooltip tip={{ x: Math.min(W - 80, Math.max(80, x(hover))), y: Math.max(0, y(data[hover].value) - 10), value: `${Math.round(data[hover].value)} %`, label: data[hover].tip }} />}
    </div>
  );
}

const rest = (parts) => parts.reduce((a, p) => a + p.value, 0);

/** Barre segmentée fine (parts d'un tout), sans texte : la légende et les chiffres sont à côté. */
export function SegBar({ parts, total }) {
  const t = total ?? parts.reduce((a, p) => a + p.value, 0);
  return (
    <div class="segbar" role="img" aria-label={parts.map((p) => `${p.label} : ${p.value}`).join(', ')}>
      {t > 0 && parts.filter((p) => p.value > 0).map((p) => <span title={`${p.label} : ${p.value}`} style={{ flexGrow: p.value, flexBasis: 0, background: p.color }} />)}
      {t > rest(parts) && <span style={{ flexGrow: t - rest(parts), flexBasis: 0, minWidth: 0 }} />}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div class="legend">
      {items.map((it) => <span><i style={{ background: it.color }} />{it.label}</span>)}
    </div>
  );
}

/** Tableau des données d'un graphique (repli accessible). */
export function DataTable({ head, rows }) {
  return (
    <details class="viz-table">
      <summary>Voir les données</summary>
      <div class="table-wrap">
        <table>
          <thead><tr>{head.map((h) => <th>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr>{r.map((c) => <td>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
