/* ============================ 程序化示意图 ============================ */

const PALETTES = {
  journal: { bg: '#FCFDFB', ink: '#12211F', line: '#0C8A72', soft: '#E3EFE9', accent: '#C9603B', label: '#46584F' },
  mechanism: { bg: '#0D2825', ink: '#EAF6F0', line: '#59D8BC', soft: 'rgba(89,216,188,.14)', accent: '#E8A06F', label: '#A9C4BB' },
  infographic: { bg: '#F3F1E9', ink: '#1C2A27', line: '#2E6E8E', soft: '#DCE6E3', accent: '#C9603B', label: '#4A5A55' },
  render: { bg: '#081A18', ink: '#DFF6EE', line: '#3FBF9F', soft: 'rgba(63,191,159,.18)', accent: '#F2C078', label: '#9FC4B9' },
  sketch: { bg: '#F8F6EF', ink: '#2A2721', line: '#3C5F52', soft: '#E7E2D5', accent: '#B4552F', label: '#5C564A' }
};

const FALLBACK_TERMS = ['信号', '细胞', '表型', '通路', '靶点', '环境'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickTerms(prompt) {
  const tokens = String(prompt || '').split(/[，,。.;；:：\s/]+/).filter(t => t.length >= 2 && t.length <= 8);
  const zh = tokens.filter(t => /[一-龥]/.test(t));
  const picked = zh.slice(0, 3);
  while (picked.length < 3) picked.push(FALLBACK_TERMS[picked.length]);
  return picked;
}

function ratioSize(ratio) {
  const [w, h] = ratio.split('x').map(Number);
  const W = 600;
  return { W, H: Math.round((W * h) / w) };
}

function makeFigure(prompt, styleKey = 'journal', ratio = '1536x1024', variant = 0) {
  const pal = PALETTES[styleKey] || PALETTES.journal;
  const { W, H } = ratioSize(ratio);
  const terms = pickTerms(prompt);
  const seed = hash(`${prompt}|${variant}`);
  const rnd = rngFrom(seed);
  const layout = ['cycle', 'flow', 'radial', 'grid'][(seed + variant) % 4];
  const title = (terms[0] + ' · 机制示意').slice(0, 18);

  const grid = `
    <g opacity=".5" stroke="${pal.line}" stroke-opacity=".10" stroke-width="1">
      ${Array.from({ length: Math.floor(W / 60) }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="${H}" />`).join('')}
      ${Array.from({ length: Math.floor(H / 60) }, (_, i) => `<line x1="0" y1="${i * 60}" x2="${W}" y2="${i * 60}" />`).join('')}
    </g>`;

  const head = `
    <text x="26" y="30" font-family="ui-monospace, SF Mono, monospace" font-size="9" letter-spacing="1.4" fill="${pal.label}" opacity=".85">${esc(title.toUpperCase())}</text>
    <line x1="26" y1="40" x2="${W - 26}" y2="40" stroke="${pal.line}" stroke-opacity=".22" />`;

  const legend = `
    <g transform="translate(${W - 26}, ${H - 20})" font-family="-apple-system, PingFang SC, sans-serif" font-size="8" fill="${pal.label}" text-anchor="end" opacity=".8">
      <text x="0" y="0">${esc(terms[1])} / ${esc(terms[2])} · 示意预览</text>
    </g>`;

  let body = '';

  if (layout === 'cycle') {
    const cx = W / 2, cy = H / 2 + 8, rx = W * 0.30, ry = H * 0.27;
    const angles = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6];
    const nodes = angles.map((a, i) => ({
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
      label: terms[i],
      r: 26 + rnd() * 5
    }));
    body = `
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${pal.line}" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="6 7" />
      <g stroke="${pal.line}" stroke-opacity=".5" fill="none">
        <path d="M${cx} ${cy - ry} v-16" stroke-dasharray="3 4" />
      </g>
      ${nodes.map((n, i) => `
        <g>
          <circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${pal.bg}" stroke="${pal.line}" stroke-width="1.3" />
          <circle cx="${n.x}" cy="${n.y}" r="${n.r - 7}" fill="${pal.soft}" opacity=".8" />
          <text x="${n.x}" y="${n.y + 3.5}" text-anchor="middle" font-family="-apple-system, PingFang SC, sans-serif" font-size="10" fill="${pal.ink}">${esc(n.label)}</text>
          ${i === 0 ? `<circle cx="${n.x + n.r * 0.72}" cy="${n.y - n.r * 0.72}" r="3" fill="${pal.accent}" />` : ''}
        </g>`).join('')}
      <circle cx="${cx}" cy="${cy}" r="${Math.min(W, H) * 0.085}" fill="${pal.line}" opacity=".16" />
      <circle cx="${cx}" cy="${cy}" r="${Math.min(W, H) * 0.05}" fill="${pal.ink}" />
      <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-family="-apple-system, PingFang SC, sans-serif" font-size="9" fill="${pal.bg}">目标</text>
      <g stroke="${pal.accent}" stroke-width="1.5" fill="none" stroke-linecap="round">
        <path d="M${nodes[0].x + 22} ${nodes[0].y + 8} Q ${cx - rx * 0.4} ${cy - ry * 0.55} ${cx - 30} ${cy - 14}" />
        <path d="M${nodes[1].x - 20} ${nodes[1].y - 4} Q ${cx + rx * 0.45} ${cy + ry * 0.1} ${cx + 26} ${cy + 8}" />
      </g>
      <g fill="${pal.accent}">
        <circle cx="${cx - 30}" cy="${cy - 14}" r="3" />
        <circle cx="${cx + 26}" cy="${cy + 8}" r="3" />
      </g>`;
  } else if (layout === 'flow') {
    const pad = 34, gap = 26;
    const panelW = (W - pad * 2 - gap * 2) / 3;
    const panelH = H * 0.42;
    const top = H * 0.30;
    body = `
      <g font-family="-apple-system, PingFang SC, sans-serif">
        ${[0, 1, 2].map(i => {
          const x = pad + i * (panelW + gap);
          const hi = i === 1;
          return `
            <g>
              <rect x="${x}" y="${top}" width="${panelW}" height="${panelH}" rx="8" fill="${hi ? pal.soft : 'none'}" stroke="${pal.line}" stroke-opacity="${hi ? '.9' : '.42'}" />
              <text x="${x + 12}" y="${top + 20}" font-family="ui-monospace, SF Mono, monospace" font-size="8" fill="${pal.label}">0${i + 1}</text>
              <text x="${x + 12}" y="${top + 42}" font-size="11.5" fill="${pal.ink}">${esc(terms[i])}</text>
              <line x1="${x + 12}" y1="${top + 54}" x2="${x + panelW - 12}" y2="${top + 54}" stroke="${pal.line}" stroke-opacity=".25" />
              ${[0, 1, 2].map(r => `<line x1="${x + 12}" y1="${top + 70 + r * 12}" x2="${x + panelW - 12 - (r === 2 ? 22 : 0)}" y2="${top + 70 + r * 12}" stroke="${pal.label}" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" />`).join('')}
            </g>`;
        }).join('')}
        ${[0, 1].map(i => {
          const x = pad + panelW + i * (panelW + gap);
          const y = top + panelH / 2;
          return `
            <g stroke="${pal.accent}" stroke-width="1.5" fill="none">
              <line x1="${x + 6}" y1="${y}" x2="${x + gap - 6}" y2="${y}" />
              <path d="M${x + gap - 12} ${y - 3} l6 3 l-6 3" />
            </g>`;
        }).join('')}
      </g>`;
  } else if (layout === 'radial') {
    const cx = W / 2, cy = H / 2 + 6;
    const count = 5;
    const radius = Math.min(W, H) * 0.29;
    body = `
      <circle cx="${cx}" cy="${cy}" r="${radius + 18}" fill="none" stroke="${pal.line}" stroke-opacity=".22" stroke-dasharray="2 6" />
      ${Array.from({ length: count }, (_, i) => {
        const a = (Math.PI * 2 * i) / count - Math.PI / 2;
        const x = cx + Math.cos(a) * radius;
        const y = cy + Math.sin(a) * radius;
        return `
          <line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${pal.line}" stroke-opacity=".4" />
          <circle cx="${x}" cy="${y}" r="${13 + (i % 2) * 3}" fill="${i % 2 ? pal.soft : pal.bg}" stroke="${pal.line}" stroke-width="1.2" />
          <text x="${x}" y="${y + 3}" text-anchor="middle" font-family="-apple-system, PingFang SC, sans-serif" font-size="8" fill="${pal.ink}">${esc(terms[i % 3])}</text>`;
      }).join('')}
      <circle cx="${cx}" cy="${cy}" r="${radius * 0.42}" fill="${pal.line}" opacity=".14" />
      <circle cx="${cx}" cy="${cy}" r="${radius * 0.26}" fill="${pal.ink}" />
      <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-family="-apple-system, PingFang SC, sans-serif" font-size="9" fill="${pal.bg}">${esc(terms[0])}</text>`;
  } else {
    const pad = 34, gap = 14;
    const cellW = (W - pad * 2 - gap) / 2;
    const cellH = (H * 0.58 - gap) / 2;
    const top = H * 0.30;
    body = `
      ${[0, 1, 2, 3].map(i => {
        const x = pad + (i % 2) * (cellW + gap);
        const y = top + Math.floor(i / 2) * (cellH + gap);
        return `
          <g>
            <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="6" fill="none" stroke="${pal.line}" stroke-opacity=".38" />
            <rect x="${x}" y="${y}" width="${cellW}" height="18" rx="6" fill="${pal.soft}" opacity=".85" />
            <text x="${x + 10}" y="${y + 12.5}" font-family="-apple-system, PingFang SC, sans-serif" font-size="8" fill="${pal.ink}">${esc(terms[i % 3])}</text>
            <line x1="${x + 10}" y1="${y + 30}" x2="${x + cellW - 10 - (i % 2) * 18}" y2="${y + 30}" stroke="${pal.label}" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round" />
            <line x1="${x + 10}" y1="${y + 41}" x2="${x + cellW - 10 - (i % 3) * 14}" y2="${y + 41}" stroke="${pal.label}" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round" />
          </g>`;
      }).join('')}`;
  }

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">
    <rect width="${W}" height="${H}" fill="${pal.bg}" />
    ${grid}
    ${head}
    ${body}
    ${legend}
  </svg>`;
}

