// Vertigem: opens the game, or says plainly why it cannot.
import { say } from './text.js';
const p = document.querySelector('#curtain p'); p.textContent = say('loading');
if (document.createElement('canvas').getContext('webgl2')) requestAnimationFrame(() => setTimeout(() => import('./game.js').catch(e => { p.textContent = say('broken'); throw e; }), 30)); else p.textContent = say('noWebgl');
