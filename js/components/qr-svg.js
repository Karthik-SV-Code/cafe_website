window.CC_QR = {
  renderSvg(seedText, size = 84) {
    let h = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      h ^= seedText.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const cells = 13;
    const step = size / cells;
    let rects = '';
    const isFinder = (r, c) => (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        h ^= (r * 31 + c * 17);
        h = Math.imul(h, 16777619);
        if (isFinder(r, c) || (Math.abs(h) % 2 === 0)) {
          rects += `<rect x="${(c * step).toFixed(1)}" y="${(r * step).toFixed(1)}" width="${step.toFixed(1)}" height="${step.toFixed(1)}" fill="#1C1917"/>`;
        }
      }
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="background:#fff;border-radius:6px;padding:4px">${rects}</svg>`;
  }
};
