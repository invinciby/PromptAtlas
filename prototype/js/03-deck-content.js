/* ============================ 幻灯片内容 ============================ */

const DECK_CORE = [
  {
    kind: 'bullets', title: '研究背景',
    lead: '肿瘤微环境中的巨噬细胞不是旁观者，而是血管生成与免疫抑制的共同推手。',
    points: [
      'TAM 在实体瘤中可占免疫细胞的 30%–50%',
      'M2 型极化与微血管密度呈正相关',
      '现有抗血管生成治疗普遍存在耐药'
    ]
  },
  {
    kind: 'bullets', title: '问题定义',
    lead: '把「谁在驱动」和「何时干预」拆开问，才找得到可验证的假设。',
    points: [
      '驱动来源：肿瘤细胞、巨噬细胞还是基质细胞',
      '信号轴：VEGF-A、Wnt 与外泌体之间的优先级',
      '干预窗口：血管正常化期还是免疫重建期'
    ]
  },
  {
    kind: 'diagram', title: '机制假设',
    lead: 'TAM 分泌 VEGF-A 激活内皮细胞 VEGFR2，形成缺氧—招募—血管生成的正反馈环路。',
    points: ['缺氧诱导 HIF-1α 上调', 'CSF1R 信号维持 TAM 存活', '阻断 VEGFR2 可部分逆转表型']
  },
  {
    kind: 'bullets', title: '研究设计',
    lead: '三条证据链并行，避免单一模型下的结论外推。',
    points: [
      '单细胞测序与空间转录组定位 TAM 亚群',
      '条件培养基与共培养验证分泌因子',
      '小鼠模型评估 CSF1R 抑制剂联合抗 VEGF'
    ]
  },
  {
    kind: 'chart', title: '关键结果',
    lead: '联合干预组血管密度下降 62%，CD8⁺ T 细胞浸润提升 2.4 倍。',
    bars: [{ label: '对照', value: 100 }, { label: '单药 A', value: 78 }, { label: '单药 B', value: 64 }, { label: '联合', value: 38 }]
  },
  {
    kind: 'compare', title: '与已有工作的差异',
    left: { title: '已有工作', body: '以 VEGF 单轴阻断为主，耐药常见；缺少细胞状态层面的分层评估。' },
    right: { title: '本工作', body: '同时靶向 TAM 存活与 VEGF 信号，并按细胞状态分层评估疗效。' }
  },
  {
    kind: 'quote', title: '主要结论', quote: '血管生成的开关不只在肿瘤细胞手里，TAM 是更早的那一步。', cite: '机制实验与单细胞数据共同支持'
  },
  {
    kind: 'bullets', title: '局限与下一步',
    lead: '把结论收窄到能证明的范围，再谈推广。',
    points: [
      '样本量有限，需扩大队列验证',
      '人源化模型尚未完成',
      '长期抑制 CSF1R 的毒性需评估'
    ]
  }
];

const AUDIENCE_SUBTITLE = {
  组会汇报: '课题组内部汇报 · 进展与问题',
  开题答辩: '学位论文开题 · 研究方案',
  基金申请: '项目申请 · 立项依据与可行性',
  科普讲座: '面向非专业听众 · 机制与意义'
};

function buildDeck({ topic, audience, pages, density, style }) {
  const pointLimit = density === 'lean' ? 2 : density === 'rich' ? 4 : 3;
  const need = Math.max(1, pages - 2);
  const slides = [{
    kind: 'cover', kicker: audience, title: topic,
    lead: AUDIENCE_SUBTITLE[audience] || '研究汇报', meta: '汇报人 · 课题组'
  }];

  const core = DECK_CORE.map(item => {
    if (!item.points) return item;
    return { ...item, points: item.points.slice(0, pointLimit) };
  });

  for (let i = 0; i < need; i += 1) {
    if (i < core.length) {
      slides.push(core[i]);
    } else {
      const base = core[i % core.length];
      slides.push({
        ...base,
        title: `${base.title}（续 ${Math.floor(i / core.length)})`,
        points: base.points || ['待补充证据', '待补充证据', '待补充证据'],
        lead: base.lead || '继续拆解同一问题下的次级假设。'
      });
    }
  }

  slides.push({
    kind: 'end', kicker: '讨论', title: '谢谢，欢迎提问',
    lead: '数据与大纲会随这份文件一起保存，改完再导出。', meta: 'PromptAtlas · 幻灯片生成'
  });

  return slides.map(slide => ({ ...slide, style }));
}

function slideBody(slide) {
  const kicker = `<div class="s-kicker">${esc(slide.kicker || '研究汇报')}</div>`;
  const foot = `<div class="s-foot"><span>${esc(slide.meta || 'PromptAtlas')}</span><span>${esc(slide.footer || '')}</span></div>`;

  if (slide.kind === 'cover') {
    return `${kicker}<h2>${esc(slide.title)}</h2><p class="s-lead">${esc(slide.lead || '')}</p>${foot}`;
  }
  if (slide.kind === 'section') {
    return `${kicker}<h2>${esc(slide.title)}</h2>${foot}`;
  }
  if (slide.kind === 'end') {
    return `${kicker}<h2>${esc(slide.title)}</h2><p class="s-lead">${esc(slide.lead || '')}</p>${foot}`;
  }
  if (slide.kind === 'quote') {
    return `${kicker}<h2>${esc(slide.title)}</h2><div class="s-quote">「${esc(slide.quote)}」<cite>${esc(slide.cite || '')}</cite></div>${foot}`;
  }
  if (slide.kind === 'compare') {
    return `${kicker}<h2>${esc(slide.title)}</h2>
      <div class="s-compare">
        <div><b>${esc(slide.left.title)}</b><p>${esc(slide.left.body)}</p></div>
        <div><b>${esc(slide.right.title)}</b><p>${esc(slide.right.body)}</p></div>
      </div>${foot}`;
  }
  if (slide.kind === 'chart') {
    const max = Math.max(...slide.bars.map(b => b.value));
    return `${kicker}<h2>${esc(slide.title)}</h2>
      <div class="s-body"><div class="s-col">
        <p class="s-lead">${esc(slide.lead || '')}</p>
        <div class="s-bars">
          ${slide.bars.map(b => `<div><i style="height:${Math.round((b.value / max) * 100)}%"></i><span>${esc(b.label)}</span></div>`).join('')}
        </div>
      </div></div>${foot}`;
  }
  if (slide.kind === 'diagram') {
    return `${kicker}<h2>${esc(slide.title)}</h2>
      <div class="s-body">
        <div class="s-col">
          <p class="s-lead">${esc(slide.lead || '')}</p>
          <ul class="s-points">${(slide.points || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
        <div class="s-figure">
          <svg viewBox="0 0 260 200">
            <ellipse cx="130" cy="100" rx="82" ry="58" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-dasharray="5 6" />
            <circle cx="130" cy="100" r="26" fill="currentColor" opacity=".14" />
            <circle cx="130" cy="100" r="14" fill="currentColor" opacity=".82" />
            <circle cx="130" cy="42" r="18" fill="none" stroke="currentColor" stroke-opacity=".55" />
            <circle cx="62" cy="136" r="16" fill="none" stroke="currentColor" stroke-opacity=".55" />
            <circle cx="198" cy="136" r="16" fill="none" stroke="currentColor" stroke-opacity=".55" />
            <g stroke="var(--cad)" stroke-width="1.4" fill="none" opacity=".85">
              <path d="M112 84 Q 96 66 74 122" />
              <path d="M148 84 Q 166 66 188 122" />
            </g>
          </svg>
        </div>
      </div>${foot}`;
  }
  return `${kicker}<h2>${esc(slide.title)}</h2>
    <div class="s-body"><div class="s-col">
      <p class="s-lead">${esc(slide.lead || '')}</p>
      <ul class="s-points">${(slide.points || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    </div></div>${foot}`;
}

function renderSlideMarkup(slide, index, total, { mini = false } = {}) {
  const kindClass = slide.kind === 'cover' || slide.kind === 'end' || slide.kind === 'section' ? ` ${slide.kind}` : '';
  // 本地示意版式只有极简/深色/手绘三套主题，新风格（学术蓝、汇报版）回落到极简
  const themeKey = ['dark', 'chalk'].includes(slide.style) ? slide.style : 'journal';
  const theme = ` theme-${themeKey}`;
  const footer = slide.footer || (slide.kind === 'cover' ? '' : `${String(index + 1).padStart(2, '0')} / ${total}`);
  const withFooter = slideBody({ ...slide, footer });
  return `<article class="slide${kindClass}${theme}" data-slide="${index}">${withFooter}</article>`;
}

