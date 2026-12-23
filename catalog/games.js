// The catalog list. To add a game, add an item here and create catalog/<id>/ with:
// backdrop.webp (1920×1080), card.webp (960×540, title included), cover.webp (800×1120), logo.webp (transparent) and clip.mp4 (1280×720).
// When the title art has words to translate, set artByLang and name the files logo.en.webp, logo.pt.webp, card.en.webp and card.pt.webp.
// The first item opens the spotlight.
export const GAMES = [
  {
    id: 'sal-e-ferro', name: 'Sal e Ferro', isNew: true, needsInput: 'mouse',
    en: {
      genre: 'Action', summary: 'The sea has dried up. With an anchor on a chain, cross the bed of salt and face what was left down there.', tags: ['Action', 'Realistic', 'Keyboard and mouse'],
      specs: { 'Look': 'Realistic, in late afternoon light', 'Download on opening': '36 MB, or 58 MB on high-resolution screens', 'Runs on': 'Computers with a good graphics card' },
      controls: [['W A S D', 'walk'], ['Mouse', 'camera'], ['Click', 'strike'], ['Right click', 'aim the anchor'], ['R', 'pull the anchor'], ['Q', 'parry'], ['Space', 'dodge'], ['M', 'sound']],
    },
    pt: {
      genre: 'Ação', summary: 'O mar secou. Com uma âncora presa na corrente, atravesse o fundo de sal e enfrente o que ficou lá embaixo.', tags: ['Ação', 'Realista', 'Teclado e mouse'],
      specs: { 'Visual': 'Realista, com luz de fim de tarde', 'Baixa ao abrir': '36 MB, ou 58 MB em telas de alta resolução', 'Roda em': 'Computador com boa placa de vídeo' },
      controls: [['W A S D', 'andar'], ['Mouse', 'câmera'], ['Clique', 'golpear'], ['Botão direito', 'mirar a âncora'], ['R', 'puxar a âncora'], ['Q', 'aparar'], ['Espaço', 'esquivar'], ['M', 'som']],
    },
  },
  {
    id: 'vitral', name: 'Vitral',
    en: {
      genre: 'Stylish action', summary: 'The saints left their stained glass windows. With a blade made of the same glass, break them in style: the better you fight, the more the rose window lights up.', tags: ['Stylish action', 'Stained glass', 'Keyboard, gamepad or touch'],
      specs: { 'Look': 'A cathedral lit through its own windows', 'Download on opening': 'Under 1 MB', 'Runs on': 'Computers and phones' },
      controls: [['W A S D', 'walk'], ['Mouse', 'look around'], ['Click', 'blade'], ['Right click', 'shards'], ['E', 'launch'], ['Space', 'jump'], ['Shift', 'dodge'], ['Q', 'rose'], ['P', 'pause'], ['M', 'sound']],
    },
    pt: {
      genre: 'Ação com estilo', summary: 'Os santos saíram dos vitrais. Com uma lâmina feita do mesmo vidro, quebre cada um com estilo: quanto melhor você luta, mais a rosácea acende.', tags: ['Ação com estilo', 'Vitral', 'Teclado, controle ou toque'],
      specs: { 'Visual': 'Uma catedral iluminada pelos próprios vitrais', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
      controls: [['W A S D', 'andar'], ['Mouse', 'olhar em volta'], ['Clique', 'lâmina'], ['Botão direito', 'cacos'], ['E', 'lançar para o alto'], ['Espaço', 'pular'], ['Shift', 'esquivar'], ['Q', 'rosácea'], ['P', 'pausa'], ['M', 'som']],
    },
  },
  {
    id: 'vertigem', name: 'Vertigem',
    en: {
      genre: 'Action adventure', summary: 'A city printed like a comic book. Swing on lines of ink, dive between the towers and win back the colors from a dragon folded out of misprinted pages.', tags: ['Action adventure', 'Comic book', 'Keyboard, gamepad or touch'],
      specs: { 'Look': 'A comic in motion, with dots, ink and plates out of register', 'Download on opening': 'Under 1 MB', 'Runs on': 'Computers and phones' },
      controls: [['Space', 'hold to swing, let go to fly'], ['A D', 'steer'], ['Shift', 'dive'], ['Mouse', 'look around'], ['P', 'pause'], ['M', 'sound']],
    },
    pt: {
      genre: 'Ação e aventura', summary: 'Uma cidade impressa como gibi. Balance em linhas de tinta, mergulhe entre os prédios e recupere as cores de um dragão dobrado com páginas mal impressas.', tags: ['Ação e aventura', 'Gibi', 'Teclado, controle ou toque'],
      specs: { 'Visual': 'Gibi em movimento, com retícula, nanquim e cores fora de registro', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
      controls: [['Espaço', 'segurar para balançar, soltar para voar'], ['A D', 'direção'], ['Shift', 'mergulho'], ['Mouse', 'olhar em volta'], ['P', 'pausa'], ['M', 'som']],
    },
  },
  {
    id: 'avesso', name: 'Avesso',
    en: {
      genre: 'Exploration', summary: 'A raft, a planet made of sea and one button that turns the whole world inside out. What was the far side becomes the sky.', tags: ['Exploration', 'Surreal', 'Keyboard, gamepad or touch'],
      specs: { 'Look': 'Endless sunset outside, glowing night inside', 'Download on opening': '1.4 MB', 'Runs on': 'Computers and phones' },
      controls: [['A D', 'steer'], ['W S', 'sail'], ['Space', 'turn the world'], ['Mouse', 'look around'], ['P', 'pause'], ['M', 'sound']],
    },
    pt: {
      genre: 'Exploração', summary: 'Uma jangada, um planeta feito de mar e um botão que vira o mundo inteiro do avesso. O outro lado do planeta passa a ser o céu.', tags: ['Exploração', 'Surreal', 'Teclado, controle ou toque'],
      specs: { 'Visual': 'Pôr do sol sem fim por fora, noite que brilha por dentro', 'Baixa ao abrir': '1,4 MB', 'Roda em': 'Computador e celular' },
      controls: [['A D', 'leme'], ['W S', 'vela'], ['Espaço', 'virar o mundo'], ['Mouse', 'olhar em volta'], ['P', 'pausa'], ['M', 'som']],
    },
  },
  {
    id: 'ladeira', name: 'Ladeira',
    en: {
      genre: 'Racing', summary: 'Duda, Seu Bigode, Fiapo and Paçoca let their homemade karts go at the top of the hill. First one to the beach wins.', tags: ['Racing', 'Clay', 'Keyboard, gamepad or touch'],
      specs: { 'Look': 'Modeling clay, from golden afternoon to night', 'Download on opening': 'Under 1 MB', 'Runs on': 'Computers and phones' },
      controls: [['← →', 'steer'], ['Space', 'drift'], ['E', 'gust'], ['R', 'back to the street'], ['P', 'pause'], ['M', 'sound']],
    },
    pt: {
      genre: 'Corrida', summary: 'Duda, Seu Bigode, Fiapo e Paçoca soltam os carrinhos de rolimã no alto do morro. Ganha quem chegar primeiro na praia.', tags: ['Corrida', 'Massinha', 'Teclado, controle ou toque'],
      specs: { 'Visual': 'Massinha, da tarde dourada até a noite', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
      controls: [['← →', 'virar'], ['Espaço', 'derrapar'], ['E', 'sopro'], ['R', 'voltar à rua'], ['P', 'pausa'], ['M', 'som']],
    },
  },
  {
    id: 'peleja', name: 'Peleja', artByLang: true,
    en: {
      genre: 'Fighting', summary: 'Zefa versus the Midnight Ox. A Brazilian folk booklet you can play, with a machete that splits whatever it touches and a lasso that pulls, swings and throws.', tags: ['Fighting', 'Woodcut', 'Keyboard, gamepad or touch'],
      specs: { 'Look': 'Cordel woodcut in 3D', 'Download on opening': 'Under 1 MB', 'Runs on': 'Computers and phones' },
      controls: [['W A S D', 'walk'], ['Click', 'machete'], ['Right click', 'lasso'], ['Q', 'parry'], ['Space', 'dodge'], ['E', 'cordel strike'], ['P', 'pause'], ['M', 'sound']],
    },
    pt: {
      genre: 'Luta', summary: 'Zefa contra o Boi da Meia-Noite. Um cordel que se joga, com um facão que parte tudo o que toca e um laço que puxa, gira e arremessa.', tags: ['Luta', 'Xilogravura', 'Teclado, controle ou toque'],
      specs: { 'Visual': 'Xilogravura de cordel em 3D', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
      controls: [['W A S D', 'andar'], ['Clique', 'facão'], ['Botão direito', 'laço'], ['Q', 'aparar'], ['Espaço', 'esquivar'], ['E', 'golpe de cordel'], ['P', 'pausa'], ['M', 'som']],
    },
  },
];
