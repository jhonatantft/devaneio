// Ladeira: input. Keyboard, gamepad and touch land in the same place (E.x, E.drift, E.turbo, E.brakes).
import { lim, pulls } from './base.js';
export function createInput(J) {
  const K = new Set(), E = { x: 0, drift: false, turbo: false, brakes: false, pushes: false, kind: matchMedia('(pointer: coarse)').matches ? 'touch' : 'key', finger: { x: 0, drift: false } };
  const uses = t => { if (E.kind !== t) { E.kind = t; J.screen?.device(t); } }; E.uses = uses;
  const anyOf = (...c) => c.some(k => K.has(k)); let dir = 0;
  // first action on each screen: start, resume, repeat
  E.confirms = () => { if (J.isPaused) { J.pause(false); return true; } if (J.phase === 'menu') { J.begins(); return true; } if (J.phase === 'end' && J.frame) { J.begins(); return true; } return false; };
  addEventListener('keydown', k => {
    if (k.metaKey || k.ctrlKey || k.altKey) return; const c = k.code; if (c.startsWith('Arrow') || c === 'Space' || c === 'Tab' && J.phase === 'race') k.preventDefault(); if (k.repeat) return; uses('key'); J.sound.turnOn(); K.add(c);
    if (c === 'Escape' || c === 'KeyP') return void J.pause(); if (c === 'KeyM') return void J.muted(); if (c === 'Enter' || c === 'Space') { const f = document.activeElement; if (f?.matches?.('a')) return; if (f?.matches?.('button') && f.offsetParent && getComputedStyle(f).visibility !== 'hidden') { k.preventDefault(); f.click(); return; } } if ((c === 'Enter' || c === 'Space') && E.confirms()) { k.preventDefault(); return; } if (J.isPaused) return;
    if (c === 'KeyR') J.putBack(); if (c === 'KeyE' || c === 'KeyJ') E.turbo = true; if (['ArrowUp', 'KeyW', 'Space', 'Enter'].includes(c)) E.pushes = true;
  });
  addEventListener('keyup', k => K.delete(k.code)); E.releases = () => { K.clear(); E.finger.x = 0; E.finger.drift = false; E.finger.id = null; E.turbo = E.pushes = false; J.screen?.steerPad?.(null); };
  addEventListener('contextmenu', k => k.preventDefault());
  // touch: the left half is the wheel (drag the finger), on the right are drift and gust
  const target = t => t?.closest?.('a,button'); addEventListener('pointerdown', k => { window.focus(); J.sound.turnOn(); if (k.pointerType !== 'mouse') uses('touch'); if (target(k.target) || J.isPaused) return; if (J.phase === 'countNow') E.pushes = true; if (k.pointerType === 'mouse') return; if (J.phase === 'race' || J.phase === 'countNow') { if (E.finger.id == null && k.clientX < innerWidth * .55) { E.finger.id = k.pointerId; E.finger.x0 = k.clientX; E.finger.y0 = k.clientY; E.finger.x = 0; J.screen.steerPad(k.clientX, k.clientY, 0); } } });
  addEventListener('pointermove', k => { const d = E.finger; if (k.pointerId !== d.id) return; const r = Math.min(74, innerWidth * .16), x = (k.clientX - d.x0) / r; if (Math.abs(x) > 1) d.x0 = k.clientX - Math.sign(x) * r; d.x = lim(x, -1, 1); J.screen.steerPad(d.x0, d.y0, d.x); });
  const letsGo = k => { const d = E.finger; if (k.pointerId === d.id) { d.id = null; d.x = 0; J.screen.steerPad(null); } }; addEventListener('pointerup', letsGo); addEventListener('pointercancel', letsGo);
  E.button = (el, descends, rises) => { el.addEventListener('pointerdown', k => { k.preventDefault(); k.stopPropagation(); J.sound.turnOn(); uses('touch'); try { el.setPointerCapture(k.pointerId); } catch { } el.classList.add('presses'); descends(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('presses'); rises?.(); }); };
  // gamepad
  let g0 = []; const pad = () => { const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (!g) { g0 = []; return null; } const b = g.buttons.map(q => q.pressed || q.value > .5), isNew = i => b[i] && !g0[i]; if (b.some(q => q) || Math.abs(g.axes[0]) > .4) uses('joypad'); let ok = true; if ((isNew(0) || isNew(9)) && E.confirms()) ok = false; else if (isNew(9)) { J.pause(); ok = false; } if (ok) { if (isNew(2) || isNew(1) || isNew(4)) E.turbo = true; if (isNew(3)) J.putBack(); if (isNew(0) || isNew(7) || isNew(12)) E.pushes = true; } g0 = b; const x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), e = Math.abs(g.axes[0]) > .14 ? (g.axes[0] - Math.sign(g.axes[0]) * .14) / .86 : 0; return { x: x || e, d: ok && (b[0] || b[5] || b[7]), f: b[6] }; };
  E.shakes = (f, ms) => { try { const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (E.kind === 'joypad') g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: lim(f, 0, 1), weakMagnitude: lim(f * .7, 0, 1) }); if (E.kind === 'touch' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(Math.round(ms * lim(f, 0, 1) * .35)); } catch { } };
  E.step = dt => {
    const p = pad(), k = (anyOf('ArrowRight', 'KeyD') ? 1 : 0) - (anyOf('ArrowLeft', 'KeyA') ? 1 : 0);
    // a key is on or off, but Duda's arm is not: it goes up fast and comes back even faster
    dir = pulls(dir, k, k === 0 || k * dir < 0 ? 16 : 8.5, dt); if (Math.abs(dir) < .01) dir = 0; let x = dir; if (p && Math.abs(p.x) > .05) x = p.x; if (E.finger.id != null) x = E.finger.x; E.x = lim(x, -1, 1);
    E.drift = anyOf('Space', 'ShiftLeft', 'ShiftRight') || !!p?.d || E.finger.drift; E.brakes = anyOf('ArrowDown', 'KeyS') || !!p?.f;
  };
  return E;
}
