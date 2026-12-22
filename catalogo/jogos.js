// A lista do catálogo. Para pôr um jogo novo, acrescente um item aqui e crie catalogo/<id>/ com:
// fundo.webp (1920×1080), cartao.webp (960×540, já com o título), capa.webp (800×1120), logo.webp (fundo transparente) e clipe.mp4 (1280×720).
// O primeiro da lista abre o destaque.
export const JOGOS = [
  {
    id: 'ladeira', nome: 'Ladeira', genero: 'Corrida', novo: true, resumo: 'Duda, Seu Bigode, Fiapo e Paçoca soltam os carrinhos de rolimã no alto do morro. Ganha quem chegar primeiro na praia.',
    marcas: ['Corrida', 'Massinha', 'Teclado, controle ou toque'], ficha: { 'Visual': 'Massinha, da tarde dourada até a noite', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
    controles: [['← →', 'virar'], ['Espaço', 'derrapar'], ['E', 'sopro'], ['R', 'voltar à rua'], ['P', 'pausa'], ['M', 'som']],
  },
  {
    id: 'sal-e-ferro', nome: 'Sal e Ferro', genero: 'Ação', pede: 'mouse', resumo: 'O mar secou. Com uma âncora presa na corrente, atravesse o fundo de sal e enfrente o que ficou lá embaixo.',
    marcas: ['Ação', 'Realista', 'Teclado e mouse'], ficha: { 'Visual': 'Realista, com luz de fim de tarde', 'Baixa ao abrir': '36 MB, ou 58 MB em telas de alta resolução', 'Roda em': 'Computador com boa placa de vídeo' },
    controles: [['W A S D', 'andar'], ['Mouse', 'câmera'], ['Clique', 'golpear'], ['Botão direito', 'mirar a âncora'], ['R', 'puxar a âncora'], ['Q', 'aparar'], ['Espaço', 'esquivar'], ['M', 'som']],
  },
  {
    id: 'peleja', nome: 'Peleja', genero: 'Luta', resumo: 'Zefa contra o Boi da Meia-Noite. Um cordel que se joga, com um facão que parte tudo o que toca e um laço que puxa, gira e arremessa.',
    marcas: ['Luta', 'Xilogravura', 'Teclado, controle ou toque'], ficha: { 'Visual': 'Xilogravura de cordel em 3D', 'Baixa ao abrir': 'Menos de 1 MB', 'Roda em': 'Computador e celular' },
    controles: [['W A S D', 'andar'], ['Clique', 'facão'], ['Botão direito', 'laço'], ['Q', 'aparar'], ['Espaço', 'esquivar'], ['E', 'golpe de cordel'], ['P', 'pausa'], ['M', 'som']],
  },
];
