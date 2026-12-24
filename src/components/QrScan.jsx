// Scanner le QR code d'invitation d'une classe avec la caméra (ou depuis une photo).
// Lecteur du navigateur (BarcodeDetector, Android/Chrome) ; sinon jsQR, chargé à la demande (iPhone…).
import { useEffect, useRef, useState } from 'preact/hooks';
import { Sheet } from './Toasts.jsx';
import { Icon } from './Icon.jsx';

/** Code et nom de classe lus dans un QR code (lien d'invitation Epsilon ou code seul), sinon null. */
export function parseInvite(text) {
  const t = String(text || '').trim();
  const m = t.match(/[#?&]c=([A-Za-z0-9-]{8,})/);
  if (m) {
    const n = t.match(/[?&]n=([^&#]*)/);
    let name = '';
    try { name = n ? decodeURIComponent(n[1].replace(/\+/g, ' ')) : ''; } catch { name = ''; }
    return { code: m[1].toUpperCase().replace(/[^A-Z0-9]/g, ''), name };
  }
  if (/^[A-Za-z0-9]{4}(-?[A-Za-z0-9]{2,4}){1,3}$/.test(t) && t.replace(/-/g, '').length >= 8) return { code: t.toUpperCase().replace(/[^A-Z0-9]/g, ''), name: '' };
  return null;
}

let nativeOk = null;
async function nativeDetector() {
  if (nativeOk === false) return null;
  try {
    if (!('BarcodeDetector' in window)) throw new Error('absent');
    const formats = await window.BarcodeDetector.getSupportedFormats?.();
    if (formats && !formats.includes('qr_code')) throw new Error('pas de QR');
    nativeOk = true;
    return new window.BarcodeDetector({ formats: ['qr_code'] });
  } catch { nativeOk = false; return null; }
}
let jsqrP = null;
const loadJsQR = () => (jsqrP ||= import('../vendor/jsQR.js').then((m) => m.default));

/** Lit un QR code dans une image, une vidéo ou un canvas : son texte, ou null. */
async function decode(source, canvas, det) {
  if (det) {
    try { const r = await det.detect(source); if (r?.length) return r[0].rawValue; } catch { /* image pas prête */ }
    return null;
  }
  const w0 = source.videoWidth || source.naturalWidth || source.width;
  const h0 = source.videoHeight || source.naturalHeight || source.height;
  if (!w0 || !h0) return null;
  const k = Math.min(1, 720 / Math.max(w0, h0));
  const w = Math.round(w0 * k), h = Math.round(h0 * k);
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0, w, h);
  const jsQR = await loadJsQR();
  const r = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
  return r?.data || null;
}

/**
 * Feuille « Scanner le QR code » : vidéo de la caméra arrière, lecture en continu.
 * onFound({ code, name }) quand un QR code d'invitation est lu. Pour un autre genre de QR code :
 * parse(texte) → ce qu'on y lit ou null, et les textes title, intro, bad.
 */
export function QrScanSheet({ onClose, onFound, parse = parseInvite, title = 'Scanner le QR code',
  intro = 'Vise le QR code de la classe : sur le téléphone d’un camarade (onglet Classe → nom de la classe → QR code) ou sur une affiche.',
  bad = 'Ce QR code n’est pas une invitation Epsilon. Vise celui de ta classe (onglet Classe → nom de la classe → QR code).' }) {
  const video = useRef(null);
  const canvas = useRef(null);
  const file = useRef(null);
  const [state, setState] = useState('start'); // start | live | denied | nocam | error
  const [hint, setHint] = useState('');
  const done = useRef(false);

  const found = (text) => {
    const inv = parse(text);
    if (!inv) { setHint(bad); return false; }
    if (done.current) return true;
    done.current = true;
    onFound(inv);
    return true;
  };

  useEffect(() => {
    let stream = null, timer = 0, stopped = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setState('nocam'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      } catch (e) {
        setState(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'nocam');
        return;
      }
      if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
      const v = video.current;
      v.srcObject = stream;
      v.setAttribute('playsinline', '');
      await v.play().catch(() => {});
      setState('live');
      const det = await nativeDetector();
      if (!det) loadJsQR().catch(() => {});
      const tick = async () => {
        if (stopped || done.current) return;
        if (v.readyState >= 2) {
          const text = await decode(v, canvas.current, det).catch(() => null);
          if (text && found(text)) return;
        }
        timer = setTimeout(tick, 180);
      };
      tick();
    })();
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const fromPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setHint('Lecture de la photo…');
    const url = URL.createObjectURL(f);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const det = await nativeDetector();
      let text = await decode(img, canvas.current, det);
      if (!text && det) text = await decode(img, canvas.current, null); // second essai avec jsQR
      if (!text) setHint('Aucun QR code trouvé sur cette photo. Recadre-le bien en entier et réessaie.');
      else if (found(text)) setHint('');
    } catch { setHint('Photo illisible.'); }
    URL.revokeObjectURL(url);
  };

  return (
    <Sheet onClose={onClose}>
      <h2>{title}</h2>
      <p class="small muted" style={{ marginTop: 0 }}>{intro}</p>
      <div class={`qr-cam ${state}`}>
        <video ref={video} muted playsInline autoplay />
        {state === 'live' && <span class="qr-frame" aria-hidden="true" />}
        {state === 'start' && <span class="qr-cam-msg"><Icon name="camera" size={28} /> Ouverture de la caméra…</span>}
        {state === 'denied' && <span class="qr-cam-msg"><Icon name="camera" size={28} />Accès à la caméra refusé. Autorise-la dans les réglages du navigateur (icône à gauche de l’adresse), ou choisis une photo du QR code.</span>}
        {state === 'nocam' && <span class="qr-cam-msg"><Icon name="camera" size={28} />Pas de caméra disponible ici. Choisis une photo ou une capture d’écran du QR code.</span>}
      </div>
      <canvas ref={canvas} hidden />
      {hint && <p class="small qr-hint" role="status">{hint}</p>}
      <button class="btn outline" style={{ width: '100%', marginTop: 12 }} onClick={() => file.current?.click()}><Icon name="image" size={16} /> Choisir une photo du QR code</button>
      <input ref={file} type="file" accept="image/*" hidden onChange={fromPhoto} />
    </Sheet>
  );
}
