// Alternador de tema do site desativado e removido
(function () {
  function cleanupTheme() {
    try {
      document.querySelectorAll('.theme-switch-wrapper, .theme-switch, #siteThemeCheckbox, .btn-theme-site, .theme-switch-icon').forEach(function (el) {
        el.remove();
      });
      document.body.classList.remove('theme-dark');
      localStorage.removeItem('mixTema');
    } catch (e) {}
  }
  cleanupTheme();
  document.addEventListener('DOMContentLoaded', cleanupTheme);
})();
