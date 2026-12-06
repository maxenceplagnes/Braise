// Preact 11 n'ajoute plus « px » aux nombres des styles en ligne
// (style={{ marginTop: 14 }} était ignoré). On le refait ici, une fois pour toute l'appli.
import { options } from 'preact';

const UNITLESS = /^(?:opacity|zIndex|flex|flexGrow|flexShrink|order|lineHeight|fontWeight|zoom|gridRow|gridColumn|gridRowStart|gridRowEnd|gridColumnStart|gridColumnEnd|aspectRatio|scale|animationIterationCount|tabSize|widows|orphans|fillOpacity|strokeOpacity|strokeWidth|columnCount)$/;

const prev = options.vnode;
options.vnode = (v) => {
  const st = typeof v.type === 'string' && v.props ? v.props.style : null;
  if (st && typeof st === 'object') {
    let out = null;
    for (const k in st) {
      const val = st[k];
      if (typeof val === 'number' && val !== 0 && k[0] !== '-' && !UNITLESS.test(k)) (out ||= { ...st })[k] = `${val}px`;
    }
    if (out) v.props.style = out;
  }
  if (prev) prev(v);
};
