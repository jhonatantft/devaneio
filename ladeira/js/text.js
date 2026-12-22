// Ladeira: every text on screen, in English and Portuguese.
import { texts } from '../../shared/lang.js';
const keys = l => l.map(([k, d]) => `<span>${k ? `<b>${k}</b>` : ''}${d}</span>`).join('');
export const { say, fill } = texts({
  en: {
    canvas: 'Ladeira, a downhill race in homemade karts', loading: 'Kneading the clay', catalog: 'Catalog', go: 'Go!', roll: "Let's roll", gust: 'Gust', drift: 'Drift', pause: 'Paused', pauseButton: 'Pause', resume: 'Resume', restart: 'Restart', again: 'Again', finish: 'Finish',
    soundOn: 'Sound on', soundOff: 'Sound off', best: 'Best run', bestShort: 'best', newBest: 'New best run!', place: n => n + ['st', 'nd', 'rd', 'th'][n - 1], places: ['First place!', 'Second place', 'Third place', 'Fourth place'],
    perfectPush: 'Perfect push', goodPush: 'Good push', tooEarly: 'Too early', kiteFlight: 'Kite flight', cleanLanding: 'Clean landing', roughLanding: 'Rough landing', gustNotice: 'Gust!', slipstream: 'Slipstream',
    keys: { key: keys([['← →', 'steer'], ['Space', 'hold to drift'], ['E', 'gust'], ['R', 'back to the street'], ['M', 'sound'], ['P', 'pause']]), joypad: keys([['L', 'steer'], ['A', 'drift'], ['X', 'gust'], ['Y', 'back to the street']]), touch: keys([['', 'Drag on the left to steer'], ['', 'Hold Drift, then let go']]) },
    pushHint: { key: 'Press <b>↑</b> right on <b>Go</b>', joypad: 'Press <b>A</b> right on <b>Go</b>', touch: 'Tap right on <b>Go</b> for a head start' },
    steerHint: { key: '<b>←</b> <b>→</b> to steer', joypad: 'Steer with the left stick', touch: 'Drag on the left to steer' },
    driftHint: { key: 'Hold <b>Space</b> through the bend, then let go', joypad: 'Hold <b>A</b> through the bend, then let go', touch: 'Hold <b>Drift</b> through the bend, then let go' },
    gustHint: { key: 'Gust is full: press <b>E</b>', joypad: 'Gust is full: press <b>X</b>', touch: 'Gust is full: tap <b>Gust</b>' },
  },
  pt: {
    canvas: 'Ladeira, corrida de carrinho de rolimã', loading: 'Amassando a massinha', catalog: 'Catálogo', go: 'Já!', roll: 'Descer', gust: 'Sopro', drift: 'Derrapa', pause: 'Pausa', pauseButton: 'Pausar', resume: 'Continuar', restart: 'Recomeçar', again: 'De novo', finish: 'Chegada',
    soundOn: 'Som ligado', soundOff: 'Som desligado', best: 'Melhor descida', bestShort: 'melhor', newBest: 'Nova melhor descida!', place: n => n + 'º', places: ['Primeiro lugar!', 'Segundo lugar', 'Terceiro lugar', 'Quarto lugar'],
    perfectPush: 'Empurrão perfeito', goodPush: 'Bom empurrão', tooEarly: 'Cedo demais', kiteFlight: 'Voo de pipa', cleanLanding: 'Pouso limpo', roughLanding: 'Pouso torto', gustNotice: 'Sopro!', slipstream: 'Vácuo',
    keys: { key: keys([['← →', 'vira'], ['Espaço', 'segura e derrapa'], ['E', 'sopro'], ['R', 'volta à rua'], ['M', 'som'], ['P', 'pausa']]), joypad: keys([['L', 'vira'], ['A', 'derrapa'], ['X', 'sopro'], ['Y', 'volta à rua']]), touch: keys([['', 'Arraste à esquerda para virar'], ['', 'Segure Derrapa e solte']]) },
    pushHint: { key: 'Aperte <b>↑</b> na hora do <b>Já</b>', joypad: 'Aperte <b>A</b> na hora do <b>Já</b>', touch: 'Toque na hora do <b>Já</b> para o empurrão' },
    steerHint: { key: '<b>←</b> <b>→</b> para virar', joypad: 'Vire com o direcional', touch: 'Arraste à esquerda para virar' },
    driftHint: { key: 'Segure <b>Espaço</b> na curva e solte', joypad: 'Segure <b>A</b> na curva e solte', touch: 'Segure <b>Derrapa</b> na curva e solte' },
    gustHint: { key: 'Sopro cheio: aperte <b>E</b>', joypad: 'Sopro cheio: aperte <b>X</b>', touch: 'Sopro cheio: toque em <b>Sopro</b>' },
  },
});
