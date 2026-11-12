

setInterval(() => {
  document.querySelectorAll('.super-oferta-timer').forEach(timer => {
    const endtime = parseInt(timer.dataset.endtime);
    if (!endtime) return;
    const now = Date.now();
    const diff = endtime - now;
    const span = timer.querySelector('.timer-countdown');
    if (!span) return;
    if (diff <= 0) {
      span.textContent = 'Encerrado';
      return;
    }
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);
    span.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  });
}, 1000);
