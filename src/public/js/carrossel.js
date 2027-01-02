/**
 * COMPATIBILIDADE: Delega para o script oficial do carrossel (carrossel-destaques.js)
 */
(function() {
  "use strict";
  if (typeof window.renderizarCarrosselDestaques === "function") {
    window.renderizarCarrosselDestaques();
  }
})();
