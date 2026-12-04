async function measureMenuLabels() {
  const { layout, prepare, setLocale } = await import('./vendor/pretext-0.0.9/layout.js');
  await document.fonts.ready;
  setLocale(document.documentElement.lang);
  const links = document.querySelectorAll('.alius-anchor-nav a');
  const labels = Array.from(links, link => {
    const label = document.createElement('span');
    label.className = 'proposal-anchor-label';
    label.textContent = link.textContent;
    link.replaceChildren(label);
    return label;
  });
  const preparedLabels = new WeakMap();

  const labelResize = new ResizeObserver(entries => {
    const measurements = entries.flatMap(({ target, contentRect }) => {
      if (contentRect.width <= 0) return [];
      const style = getComputedStyle(target);
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
      const text = target.textContent;
      let cached = preparedLabels.get(target);
      if (cached?.font !== font || cached.letterSpacing !== letterSpacing || cached.text !== text) {
        cached = { font, letterSpacing, text, prepared: prepare(text, font, { letterSpacing }) };
        preparedLabels.set(target, cached);
      }
      const lineHeight = Number.parseFloat(style.lineHeight);
      const availableWidth = style.whiteSpace === 'nowrap' ? Infinity : contentRect.width;
      const { height } = layout(cached.prepared, availableWidth, lineHeight);
      return [{ target, height: `${Math.ceil(height)}px` }];
    });

    for (const { target, height } of measurements) {
      if (target.style.getPropertyValue('--measured-label-height') !== height) {
        target.style.setProperty('--measured-label-height', height);
      }
    }
  });
  labels.forEach(label => labelResize.observe(label));
}

document.addEventListener('DOMContentLoaded', () => {
  measureMenuLabels().catch(error => console.warn('Menu text measurement is unavailable.', error));
});
