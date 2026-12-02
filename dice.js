
/* Local, accessible D20. No serial, storage, or installer interaction. */
(() => {
  const init = () => {
    const button = document.getElementById('roll-d20');
    const face = document.getElementById('dice-value');
    const result = document.getElementById('dice-result');
    if (!button || !face || !result) return;
    let rolling = false;
    function roll() {
      // Rejection sampling avoids modulo bias; fallback is for older preview browsers.
      if (!globalThis.crypto?.getRandomValues) return 1 + Math.floor(Math.random() * 20);
      const sample = new Uint32Array(1);
      do { crypto.getRandomValues(sample); } while (sample[0] >= 4294967280);
      return 1 + sample[0] % 20;
    }
    button.addEventListener('click', () => {
      if (rolling) return;
      rolling = true;
      const final = roll();
      button.classList.remove('is-critical', 'is-fumble');
      const finish = () => {
        face.textContent = String(final);
        button.classList.remove('is-rolling');
        button.classList.toggle('is-critical', final === 20);
        button.classList.toggle('is-fumble', final === 1);
        result.textContent = final === 20 ? 'Natural 20! Legendary roll.' : final === 1 ? 'Natural 1! The plot thickens.' : `The Dice Have Spoken: ${final}.`;
        button.removeAttribute('aria-busy');
        rolling = false;
      };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
      button.setAttribute('aria-busy', 'true');
      button.classList.add('is-rolling');
      result.textContent = 'Rolling…';
      const timer = setInterval(() => { face.textContent = String(roll()); }, 75);
      setTimeout(() => { clearInterval(timer); finish(); }, 650);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
