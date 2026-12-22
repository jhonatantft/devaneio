// Vertigem: the sixteen posters of the city, painted once on a canvas. Shapes, dots and a few words that mean the same everywhere.
import { THREE, random, TAU } from './base.js';
import { signature } from '../../shared/signature.js';
const INK = ['#ff2d7a', '#19c8e6', '#ffd21f', '#ff6a2b', '#6a35d9', '#1b1238', '#fff3dc', '#14b98a'];
const WORDS = ['CAFÉ', 'SOL', 'RADIO', 'NOVA', 'HOTEL', 'TAXI', 'DISCO', 'KM 0', 'CINEMA', 'ZOOM', 'UP', 'NEON'];
export function createPosters(size = 1024) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), T = size / 4, r = random(77); c.width = c.height = size;
  for (let k = 0; k < 16; k++) {
    const x = k % 4 * T, y = size - T - Math.floor(k / 4) * T, [a, b, d, e] = [...INK].sort(() => r() - .5); g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); g.translate(x, y); g.fillStyle = a; g.fillRect(0, 0, T, T);
    g.fillStyle = b; g.beginPath(); if (k % 3 === 0) { g.arc(T * r.in(.3, .7), T * r.in(.3, .7), T * r.in(.25, .42), 0, TAU); } else if (k % 3 === 1) { g.moveTo(0, T * r.in(.2, .8)); g.lineTo(T, T * r.in(0, .5)); g.lineTo(T, T); g.lineTo(0, T); } else { const n = 9; for (let i = 0; i < n * 2; i++) { const q = i / n / 2 * TAU, R = T * (i % 2 ? .22 : .48); g.lineTo(T / 2 + Math.cos(q) * R, T / 2 + Math.sin(q) * R); } } g.fill();
    g.fillStyle = d; const s = T / 17, dir = r() < .5; for (let j = 0; j < 18; j++) for (let i = 0; i < 18; i++) { const w = dir ? i / 18 : j / 18, R = s * .62 * Math.max(0, 1 - w * 1.5); if (R > .6) { g.beginPath(); g.arc((i + (j % 2) * .5) * s, j * s, R, 0, TAU); g.fill(); } }
    if (k % 4 === 1) { g.strokeStyle = e; g.lineWidth = T * .035; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(T * .5, T * 1.05, T * (.2 + i * .13), Math.PI, TAU); g.stroke(); } }
    const word = WORDS[k % WORDS.length]; if (k % 5 !== 3) { g.save(); g.translate(T / 2, T * r.in(.42, .66)); g.rotate(r.in(-.12, .06)); g.transform(1, 0, -.16, 1, 0, 0); let f = T * .46; g.font = `900 ${f}px "Avenir Next Condensed","Arial Black",Impact,sans-serif`; const w = g.measureText(word).width; f *= Math.min(1.35, T * .86 / w); g.font = `900 ${f}px "Avenir Next Condensed","Arial Black",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#19c8e6'; g.fillText(word, -T * .014, T * .010); g.fillStyle = '#ff2d7a'; g.fillText(word, T * .014, -T * .006); g.fillStyle = a === '#fff3dc' ? '#1b1238' : '#fff3dc'; g.fillText(word, 0, 0); g.restore(); }
    g.globalAlpha = .5; g.strokeStyle = '#1b1238'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { g.beginPath(); const q = r() * T; g.moveTo(q, 0); g.lineTo(q + r.in(-30, 30), T); g.stroke(); } g.globalAlpha = 1;
    if (k === 6) { const S = signature(a === '#fff3dc' ? '#1b1238' : '#fff3dc', 4, 1.7), w = T * .34; g.drawImage(S, T * .60, T * .84, w, w * S.height / S.width); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
