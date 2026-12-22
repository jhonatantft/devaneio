// Sal e Ferro: every text on screen, in English and Portuguese.
import { texts } from '../../shared/lang.js';
const keys = (...l) => l.map(([k, d]) => k === '+' ? '+' : `<kbd>${k}</kbd> ${d}`).join(' &nbsp; ').replaceAll(' &nbsp; + &nbsp; ', ' + ');
export const { say, fill } = texts({
  en: {
    boss: 'The Bosun', bossText: 'went down with the ship and never let go of the mast', tagline: 'The sea is gone. What it was keeping is not.', start: 'Start', catalog: 'Catalog', died: 'You sank', end: 'End of the demo', endText: 'The lighthouse bell rang once, far away, with no one there to pull the rope.', again: 'Play again', pause: 'Paused', resume: 'Click to resume', failed: 'Could not load: ',
    controls: '<kbd>W A S D</kbd> walk <kbd>Mouse</kbd> camera <kbd>Click</kbd> strike <kbd>Right click</kbd> aim <kbd>R</kbd> pull the anchor <kbd>Q</kbd> parry <kbd>Space</kbd> dodge <kbd>M</kbd> sound',
    walkHint: keys(['W A S D', 'walk'], ['Mouse', 'look'], ['Shift', 'run']), strikeHint: keys(['Click', 'strike, three in a row'], ['Hold click', 'spin the anchor on its chain']), throwHint: keys(['Right click', 'aim'], ['+'], ['Click', 'throw the anchor'], ['R', 'pull it back']), parryHint: keys(['Q', 'as the blow lands: parry'], ['Space', 'dodge'], ['Tab', 'lock on']), finishHint: keys(['E', 'finish it']),
    bossHint: '<em class="v">Green</em> flash: you can parry &nbsp;·&nbsp; <em class="l">Orange</em> flash: dodge only',
  },
  pt: {
    boss: 'O Contramestre', bossText: 'afundou com o navio e nunca largou o mastro', tagline: 'O mar secou. O que ele guardava, não.', start: 'Começar', catalog: 'Catálogo', died: 'Você afundou', end: 'Fim da demo', endText: 'O sino do farol tocou uma vez, longe, sem ninguém para puxar a corda.', again: 'Jogar de novo', pause: 'Pausa', resume: 'Clique para voltar', failed: 'Não consegui carregar: ',
    controls: '<kbd>W A S D</kbd> andar <kbd>Mouse</kbd> câmera <kbd>Clique</kbd> golpear <kbd>Botão direito</kbd> mirar <kbd>R</kbd> puxar a âncora <kbd>Q</kbd> aparar <kbd>Espaço</kbd> esquivar <kbd>M</kbd> som',
    walkHint: keys(['W A S D', 'andar'], ['Mouse', 'olhar'], ['Shift', 'correr']), strikeHint: keys(['Clique', 'golpear, três em sequência'], ['Segure o clique', 'girar a âncora na corrente']), throwHint: keys(['Botão direito', 'mirar'], ['+'], ['Clique', 'arremessar a âncora'], ['R', 'puxar de volta']), parryHint: keys(['Q', 'na hora do golpe: aparar'], ['Espaço', 'esquivar'], ['Tab', 'travar a mira']), finishHint: keys(['E', 'terminar']),
    bossHint: 'Clarão <em class="v">verde</em>: dá para aparar &nbsp;·&nbsp; Clarão <em class="l">laranja</em>: só esquivando',
  },
});
