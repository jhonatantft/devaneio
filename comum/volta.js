// Links [data-catalogo]: dentro do catálogo (iframe) pedem para fechar o jogo; com o jogo aberto sozinho, são links comuns.
for (const tipo of ['pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'click']) addEventListener(tipo, e => {
  const a = e.target.closest?.('[data-catalogo]'); if (!a) return;
  e.stopImmediatePropagation();                                // o jogo não pode ler este toque como golpe ou "voltar da pausa"
  if (tipo === 'click' && parent !== window) { e.preventDefault(); parent.postMessage('catalogo:voltar', '*'); }
}, true);
