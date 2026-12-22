// Ladeira — entrada: teclado, controle e toque caem no mesmo lugar (E.x, E.deriva, E.turbo, E.freia).
import { lim, puxa } from './base.js';
export function criarEntrada(J) {
  const K = new Set(), E = { x: 0, deriva: false, turbo: false, freia: false, empurra: false, tipo: matchMedia('(pointer: coarse)').matches ? 'toque' : 'tecla', dedo: { x: 0, deriva: false } };
  const usa = t => { if (E.tipo !== t) { E.tipo = t; J.tela?.aparelho(t); } }; E.usa = usa;
  const algum = (...c) => c.some(k => K.has(k)); let dir = 0;
  // primeira ação em cada tela: começar, continuar, repetir
  E.confirma = () => { if (J.pausado) { J.pausa(false); return true; } if (J.fase === 'menu') { J.comeca(); return true; } if (J.fase === 'fim' && J.quadro) { J.comeca(); return true; } return false; };
  addEventListener('keydown', k => {
    if (k.metaKey || k.ctrlKey || k.altKey) return; const c = k.code; if (c.startsWith('Arrow') || c === 'Space' || c === 'Tab' && J.fase === 'corrida') k.preventDefault(); if (k.repeat) return; usa('tecla'); J.som.ligar(); K.add(c);
    if (c === 'Escape' || c === 'KeyP') return void J.pausa(); if (c === 'KeyM') return void J.mudo(); if (c === 'Enter' || c === 'Space') { const f = document.activeElement; if (f?.matches?.('a')) return; if (f?.matches?.('button') && f.offsetParent && getComputedStyle(f).visibility !== 'hidden') { k.preventDefault(); f.click(); return; } } if ((c === 'Enter' || c === 'Space') && E.confirma()) { k.preventDefault(); return; } if (J.pausado) return;
    if (c === 'KeyR') J.recoloca(); if (c === 'KeyE' || c === 'KeyJ') E.turbo = true; if (['ArrowUp', 'KeyW', 'Space', 'Enter'].includes(c)) E.empurra = true;
  });
  addEventListener('keyup', k => K.delete(k.code)); E.solta = () => { K.clear(); E.dedo.x = 0; E.dedo.deriva = false; E.dedo.id = null; E.turbo = E.empurra = false; J.tela?.volante?.(null); };
  addEventListener('contextmenu', k => k.preventDefault());
  // toque: metade esquerda é o volante (arrasta o dedo), à direita derrapa e sopro
  const alvo = t => t?.closest?.('a,button'); addEventListener('pointerdown', k => { window.focus(); J.som.ligar(); if (k.pointerType !== 'mouse') usa('toque'); if (alvo(k.target) || J.pausado) return; if (J.fase === 'conta') E.empurra = true; if (k.pointerType === 'mouse') return; if (J.fase === 'corrida' || J.fase === 'conta') { if (E.dedo.id == null && k.clientX < innerWidth * .55) { E.dedo.id = k.pointerId; E.dedo.x0 = k.clientX; E.dedo.y0 = k.clientY; E.dedo.x = 0; J.tela.volante(k.clientX, k.clientY, 0); } } });
  addEventListener('pointermove', k => { const d = E.dedo; if (k.pointerId !== d.id) return; const r = Math.min(74, innerWidth * .16), x = (k.clientX - d.x0) / r; if (Math.abs(x) > 1) d.x0 = k.clientX - Math.sign(x) * r; d.x = lim(x, -1, 1); J.tela.volante(d.x0, d.y0, d.x); });
  const larga = k => { const d = E.dedo; if (k.pointerId === d.id) { d.id = null; d.x = 0; J.tela.volante(null); } }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga);
  E.botao = (el, desce, sobe) => { el.addEventListener('pointerdown', k => { k.preventDefault(); k.stopPropagation(); J.som.ligar(); usa('toque'); try { el.setPointerCapture(k.pointerId); } catch { } el.classList.add('aperta'); desce(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('aperta'); sobe?.(); }); };
  // controle
  let g0 = []; const pad = () => { const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (!g) { g0 = []; return null; } const b = g.buttons.map(q => q.pressed || q.value > .5), novo = i => b[i] && !g0[i]; if (b.some(q => q) || Math.abs(g.axes[0]) > .4) usa('controle'); let ok = true; if ((novo(0) || novo(9)) && E.confirma()) ok = false; else if (novo(9)) { J.pausa(); ok = false; } if (ok) { if (novo(2) || novo(1) || novo(4)) E.turbo = true; if (novo(3)) J.recoloca(); if (novo(0) || novo(7) || novo(12)) E.empurra = true; } g0 = b; const x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), e = Math.abs(g.axes[0]) > .14 ? (g.axes[0] - Math.sign(g.axes[0]) * .14) / .86 : 0; return { x: x || e, d: ok && (b[0] || b[5] || b[7]), f: b[6] }; };
  E.treme = (f, ms) => { try { const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (E.tipo === 'controle') g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: lim(f, 0, 1), weakMagnitude: lim(f * .7, 0, 1) }); if (E.tipo === 'toque' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(Math.round(ms * lim(f, 0, 1) * .35)); } catch { } };
  E.passo = dt => {
    const p = pad(), k = (algum('ArrowRight', 'KeyD') ? 1 : 0) - (algum('ArrowLeft', 'KeyA') ? 1 : 0);
    // tecla é liga e desliga; o braço da Duda não: sobe rápido, volta mais rápido ainda
    dir = puxa(dir, k, k === 0 || k * dir < 0 ? 16 : 8.5, dt); if (Math.abs(dir) < .01) dir = 0; let x = dir; if (p && Math.abs(p.x) > .05) x = p.x; if (E.dedo.id != null) x = E.dedo.x; E.x = lim(x, -1, 1);
    E.deriva = algum('Space', 'ShiftLeft', 'ShiftRight') || !!p?.d || E.dedo.deriva; E.freia = algum('ArrowDown', 'KeyS') || !!p?.f;
  };
  return E;
}
