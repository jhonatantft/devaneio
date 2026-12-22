// Peleja: every text on screen, in English and Portuguese. The verses are sextilhas, the six-line stanza of cordel booklets.
import { texts } from '../../shared/lang.js';
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const { say, fill } = texts({
  en: {
    subtitle: 'Zefa versus the<br>Midnight Ox', start: 'Start', catalog: 'Catalog', fell: 'Zefa fell', fellText: 'But no tale worth telling ends like this.', getUp: 'Get up', pause: 'Paused', resume: 'Resume', end: 'The end', again: 'Tell it again', ox: 'The Midnight Ox', oxTitle: 'The<br>Midnight Ox',
    stats: (time, cuts, parries, falls) => `${time} of fighting<br>${count(cuts, 'cut', 'cuts')} · ${count(parries, 'parry', 'parries')} · ${falls ? count(falls, 'fall', 'falls') : 'no falls'}`,
    buttons: { strike: 'Machete', lasso: 'Lasso', dodge: 'Dodge', parry: 'Parry', cordel: 'Cordel' }, touchControls: 'Left thumb walks. Buttons on the right fight.',
    controls: [['walk', 'walk'], ['strike', 'machete'], ['lasso', 'lasso'], ['parry', 'parry'], ['dodge', 'dodge'], ['cordel', 'cordel strike']],
    keys: { key: { walk: 'W A S D', strike: 'CLICK', lasso: 'RIGHT CLICK', parry: 'Q', dodge: 'SPACE', cordel: 'E' }, joypad: { walk: 'STICK', strike: 'X', lasso: 'Y', parry: 'LB', dodge: 'A', cordel: 'R3' }, touch: { walk: 'LEFT THUMB', strike: 'MACHETE', lasso: 'LASSO', parry: 'PARRY', dodge: 'DODGE', cordel: 'CORDEL' } },
    hints: { walk: ['walk', 'Head right'], strike: ['strike', 'Swing the machete at the cactus'], parry: ['parry', 'White star: parry as the blow lands'], dodge: ['dodge', 'Red star: no parrying, get out of the way'], lasso: ['lasso', 'Lasso: pull the wraith close'], spins: ['lasso', 'Hold the lasso: swing one enemy into the others'], charge: ['strike', 'Hold and let go: dash cut'], cordel: ['cordel', 'Courage is full: Cordel Strike'], ramming: ['lasso', 'When the Ox charges, rope a horn'], final: ['strike', 'Open the night'], follow: [null, 'The way is open, go on'], enraged: [null, 'The Ox has called the wraiths'] },
    verses: [
      ['THE FARM', 'They tell it so: one afternoon,|far out where thorn trees bite,|an ox as black as boiling pitch|swore to devour the light.|So Zefa took her rope, her blade|and courage for the fight.'],
      ['THE VILLAGE', 'The village stood with no one home,|the bonfire burning on.|A rooster spurred in silver crowed|where there should be a dawn.|And Death was dancing on his stilts|though every smile was gone.'],
      ['THE DRY LAKE', 'And when the clock struck midnight deep|the whole ground shook and spun:|it was the Ox, as black as pitch,|his belly full of sun.|Said Zefa: — Give us back the day|you stole from everyone!'],
      ['END OF THE FIGHT', 'Her blade cut night from end to end|and day came back aglow.|The rooster crowed, the flowers woke,|the streams began to flow.|And if you doubt a word of this,|the cowhands ought to know.'],
    ],
  },
  pt: {
    subtitle: 'de Zefa contra o<br>Boi da Meia-Noite', start: 'Começar', catalog: 'Catálogo', fell: 'Zefa caiu', fellText: 'Mas cordel que presta não acaba assim.', getUp: 'Levantar', pause: 'Pausa', resume: 'Voltar', end: 'Fim', again: 'Contar de novo', ox: 'O Boi da Meia-Noite', oxTitle: 'O Boi<br>da Meia-Noite',
    stats: (time, cuts, parries, falls) => `${time} de peleja<br>${count(cuts, 'corte', 'cortes')} · ${count(parries, 'aparada', 'aparadas')} · ${falls ? count(falls, 'queda', 'quedas') : 'nenhuma queda'}`,
    buttons: { strike: 'Facão', lasso: 'Laço', dodge: 'Pula', parry: 'Apara', cordel: 'Cordel' }, touchControls: 'Polegar esquerdo anda. Botões à direita lutam.',
    controls: [['walk', 'andar'], ['strike', 'facão'], ['lasso', 'laço'], ['parry', 'aparar'], ['dodge', 'esquivar'], ['cordel', 'golpe de cordel']],
    keys: { key: { walk: 'W A S D', strike: 'CLIQUE', lasso: 'BOTÃO DIREITO', parry: 'Q', dodge: 'ESPAÇO', cordel: 'E' }, joypad: { walk: 'ALAVANCA', strike: 'X', lasso: 'Y', parry: 'LB', dodge: 'A', cordel: 'R3' }, touch: { walk: 'POLEGAR ESQUERDO', strike: 'FACÃO', lasso: 'LAÇO', parry: 'APARA', dodge: 'PULA', cordel: 'CORDEL' } },
    hints: { walk: ['walk', 'Siga para a direita'], strike: ['strike', 'Passe o facão no mandacaru'], parry: ['parry', 'Estrela branca: apare na hora do golpe'], dodge: ['dodge', 'Estrela vermelha: não dá para aparar, desvie'], lasso: ['lasso', 'Laço: puxe a visagem para perto'], spins: ['lasso', 'Segure o laço: rode um inimigo e solte nos outros'], charge: ['strike', 'Segure e solte: corte corrido'], cordel: ['cordel', 'Coragem cheia: Golpe de Cordel'], ramming: ['lasso', 'Quando o Boi correr, lace o chifre'], final: ['strike', 'Abra a noite'], follow: [null, 'Caminho aberto, siga em frente'], enraged: [null, 'O Boi chamou as visagens'] },
    verses: [
      ['A FAZENDA', 'Contam que numa tardinha,|lá no fim do meu sertão,|um boi preto, cor de breu,|jurou comer o clarão.|E Zefa pegou o laço,|a coragem e o facão.'],
      ['O ARRAIAL', 'No arraial abandonado|a fogueira ainda ardia.|Galo de espora de prata|cantou no lugar do dia.|Na perna de pau, a morte|dançava e ninguém sorria.'],
      ['O AÇUDE SECO', "Quando deu a meia-noite|o chão todo estremeceu:|era o Boi, c'o sol no bucho,|mais escuro do que o breu.|Disse Zefa: — Boi ladrão,|devolve o que não é teu!"],
      ['FIM DA PELEJA', 'O facão abriu a noite|e o dia voltou inteiro.|Cantou galo, abriu a flor,|correu água no terreiro.|Quem duvida dessa história|vá perguntar ao vaqueiro.'],
    ],
  },
});
