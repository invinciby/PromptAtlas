<!-- canvas: 1600x900 -->
# 极简（默认风格）

正式、克制、专业的科研汇报基调：浅色背景，1 个主色（青绿）+ 1 个强调色（赭红），
字号偏大、投影友好，严格执行「上（Header）- 中（Main）- 下（Footer）」三段式。

- Header 约占 12%~15%：左侧标题 + 小节标签（kicker），下方一条细分隔线。
- Main 约占 75%~80%：本页核心信息区，留白充足，按内容选择版式。
- Footer 约占 5%~8%：右侧页码，左侧按需切换「一句话结论 / 元信息 / 文献来源」。

## 排版约束（硬性）

- 画布 1600×900，页面内边距上下 72/56px、左右 96px，页头约 112px，页脚约 48px，**主体 `.s-main` 实际可用高度约 550px、宽度 1408px**。
- 三段式靠 flex 自动撑开：`.s-main` 已经是 `flex:1`，**不要给 `.slide` / `.s-main` 写 height 或 padding**，否则三段会错位。
- `m-four` 类版式骨架必须写在 `main` 上（`m-single` / `m-two-col` / `m-media` / `m-cards-3`），只写组件不写骨架会退化成竖排堆叠。
- 容量上限：表格 `s-table` 最多 8 行；`m-cards-3` 固定三张卡；`s-flow` 最多 5 环；`s-timeline` 3–5 段；`s-metrics` 2–4 项。
- 字号已定（正文 25px、标题 52px）：**不要覆盖 `.slide`、`body`、`:root`，不要用 font-size 去「腾地方」**。放不下就删字或换版式。
- 卡片、表格这类组件自带边框和内边距，不要在外面再套一层带 padding 的 div。

## 基础样式

```css
:root{--primary:#0C8A72;--primary-soft:#F1F7F4;--primary-line:#CFE6DE;--accent:#C9603B;--bg:#FCFDFB;--ink:#12211F;--ink-2:#3A3A3C;--ink-3:#6E6E73;--ink-4:#8E8E93;--rule:#E5E5EA;--pad-x:96px;--pad-top:72px;--pad-bottom:56px;--fs-kicker:19px;--fs-title:52px;--fs-subtitle:26px;--fs-body:25px;--fs-small:21px;--fs-foot:16px;--font:"PingFang SC","Helvetica Neue","Helvetica",Arial,sans-serif;--mono:"SF Mono",Menlo,Consolas,monospace}
*{margin:0;padding:0;box-sizing:border-box}
.slide{position:relative;width:1600px;height:900px;flex:none;background:var(--bg);color:var(--ink);font-family:var(--font);padding:var(--pad-top) var(--pad-x) var(--pad-bottom);display:flex;flex-direction:column;overflow:hidden}
.s-header{position:relative;min-height:112px;display:flex;align-items:flex-start;justify-content:space-between;gap:40px;padding-bottom:20px;border-bottom:1px solid var(--rule)}
.s-header.deco-rule::after{content:"";position:absolute;left:0;bottom:-1px;width:120px;height:3px;background:var(--primary)}
.s-title-block{min-width:0;display:flex;flex-direction:column;gap:10px}
.s-kicker{display:flex;align-items:center;gap:12px;font-family:var(--mono);font-size:var(--fs-kicker);letter-spacing:.06em;color:var(--ink-3)}
.s-title{font-size:var(--fs-title);line-height:1.2;font-weight:700;letter-spacing:-.02em;color:var(--ink)}
.s-subtitle{font-size:var(--fs-subtitle);line-height:1.5;color:var(--ink-2)}
.s-header.deco-line .s-kicker::before{content:"";width:34px;height:3px;background:var(--primary);flex:none}
.s-header.deco-dot .s-kicker::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--accent);flex:none}
.s-header.deco-slash .s-kicker::before{content:"//";font-weight:700;color:var(--primary);letter-spacing:-.04em;flex:none}
.s-header.deco-capsule .s-kicker{align-self:flex-start;padding:6px 16px;border-radius:999px;background:var(--primary-soft);color:var(--primary);font-weight:600}
.s-header-logo{flex:none;height:44px;opacity:.9}
.s-main{flex:1;min-height:0;padding-top:40px;display:flex;flex-direction:column;gap:32px}
.m-single .s-lead{font-size:var(--fs-body);line-height:1.65;color:var(--ink-2);max-width:1180px}
.s-points{list-style:none;display:flex;flex-direction:column;gap:22px}
.s-points li{position:relative;padding-left:30px;font-size:var(--fs-body);line-height:1.55;color:var(--ink-2)}
.s-points li::before{content:"";position:absolute;left:0;top:15px;width:16px;height:2px;background:var(--primary)}
.s-points li b{color:var(--ink);font-weight:600}
.m-two-col{flex-direction:row;gap:56px;align-items:flex-start}
.m-two-col>.col{flex:1;min-width:0}
.m-two-col>.col.figure{flex:1.05;display:grid;place-items:center}
.m-media{flex-direction:row;gap:56px;align-items:center}
.m-media .media{flex:1.1;min-width:0}
.m-media .media img,.m-media .media svg{width:100%;height:auto;display:block}
.m-media .text{flex:1;min-width:0}
.m-cards-3{flex-direction:row;gap:28px;align-items:stretch}
.card-3{flex:1;min-width:0;background:#fff;border:1px solid var(--rule);border-radius:16px;padding:32px 30px;display:flex;flex-direction:column;gap:14px}
.card-3 .c-num{font-family:var(--mono);font-size:15px;letter-spacing:.08em;color:var(--primary)}
.card-3 h3{font-size:26px;font-weight:650;color:var(--ink);line-height:1.3}
.card-3 p{font-size:var(--fs-small);line-height:1.6;color:var(--ink-3)}
.callout{background:var(--primary-soft);border-left:5px solid var(--primary);border-radius:16px;padding:32px 36px;display:flex;flex-direction:column;justify-content:center;gap:14px}
.callout h3{font-size:25px;color:var(--primary);font-weight:700}
.callout p{font-size:var(--fs-small);line-height:1.65;color:#46584F}
.s-bars{display:flex;align-items:flex-end;gap:28px;height:260px}
.s-bars>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:10px}
.s-bars i{display:block;width:100%;border-radius:6px 6px 0 0;background:var(--primary-line)}
.s-bars>div:nth-child(3) i{background:var(--primary)}
.s-bars span{font-size:17px;color:var(--ink-3);text-align:center}
.s-footer{flex:none;min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:32px;padding-top:18px;border-top:1px solid var(--rule)}
.s-footer .f-left{min-width:0;font-size:var(--fs-foot);color:var(--ink-4)}
.s-footer .f-page{flex:none;font-family:var(--mono);font-size:var(--fs-foot);letter-spacing:.04em;color:var(--ink-4)}
.f-takeaway .f-left{font-size:19px;color:var(--ink);padding:8px 18px;border-radius:10px;background:var(--primary-soft);border-left:3px solid var(--primary)}
.f-meta .f-left{font-size:var(--fs-foot);color:var(--ink-4)}
.f-ref .f-left{font-size:15px;line-height:1.5;color:var(--ink-4);max-width:1200px}

/* 内容型组件：表格 / 数据条 / 时间轴 / 流程条 / 分层 / 指标 */
.s-table{width:100%;border-collapse:collapse;font-size:var(--fs-small);line-height:1.45}
.s-table th{background:var(--primary);color:#fff;font-weight:600;padding:12px 16px;text-align:left}
.s-table td{padding:11px 16px;border-bottom:1px solid var(--rule);color:var(--ink-2);vertical-align:middle}
.s-table tr:nth-child(even) td{background:#F7FAF8}
.s-table td.k{font-weight:600;color:var(--ink);white-space:nowrap}
.s-table tr.hl td{background:var(--primary-soft)}
.s-metrics{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:20px}
.s-metrics>div{background:#fff;border:1px solid var(--rule);border-radius:14px;padding:22px 20px;display:flex;flex-direction:column-reverse;gap:8px}
.s-metrics dt{font-size:17px;color:var(--ink-3);line-height:1.4}
.s-metrics dd{font-family:var(--mono);font-size:40px;font-weight:700;color:var(--primary);line-height:1.1}
.s-bars.horiz{flex-direction:column;align-items:stretch;height:auto;gap:16px}
.s-bars.horiz>div{flex-direction:row;align-items:center;height:auto}
.s-bars.horiz i{height:22px;border-radius:0 6px 6px 0;width:100%}
.s-timeline{position:relative;display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:24px;padding-top:10px}
.s-timeline::before{content:"";position:absolute;left:0;right:0;top:22px;height:3px;background:var(--primary-line)}
.s-timeline>div{position:relative;padding-top:42px}
.s-timeline>div::before{content:"";position:absolute;top:14px;left:0;width:18px;height:18px;border-radius:50%;background:#fff;border:4px solid var(--primary)}
.s-timeline .t-when{font-family:var(--mono);font-size:17px;color:var(--primary);font-weight:700}
.s-timeline .t-what{font-size:21px;color:var(--ink);font-weight:600;margin-top:6px}
.s-timeline .t-desc{font-size:18px;color:var(--ink-3);line-height:1.5;margin-top:6px}
.s-flow{display:flex;align-items:stretch;gap:0;list-style:none}
.s-flow li{position:relative;flex:1;display:grid;place-items:center;text-align:center;padding:18px 14px;background:#fff;border:1.5px solid var(--primary-line);border-radius:12px;font-size:21px;color:var(--ink-2);line-height:1.4}
.s-flow li+li{margin-left:34px}
.s-flow li+li::before{content:"";position:absolute;left:-26px;top:calc(50% - 7px);width:14px;height:14px;border-top:2.5px solid var(--primary);border-right:2.5px solid var(--primary);transform:rotate(45deg)}
.s-flow li em{font-style:normal;display:block;font-size:16px;color:var(--ink-4);margin-top:6px}
.s-flow li.on{background:var(--primary-soft);border-color:var(--primary);color:var(--primary);font-weight:600}
.s-layers{display:grid;grid-template-columns:120px 1fr;gap:12px;align-items:stretch}
.s-layers .layer-name{background:var(--primary);color:#fff;border-radius:10px;display:grid;place-items:center;text-align:center;font-size:19px;font-weight:600;line-height:1.4;padding:8px}
.s-layers .layer-cells{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:12px}
.s-layers .layer-cells>div{background:#fff;border:1px solid var(--rule);border-radius:10px;padding:14px 14px;font-size:17px;line-height:1.45;color:var(--ink-2)}
.s-layers .layer-cells b{display:block;color:var(--ink);font-size:18px;margin-bottom:4px}
.s-figure{display:grid;place-items:center;min-height:0}
.s-figure svg{width:100%;height:auto;max-height:100%}
.s-caption{text-align:center;font-size:17px;color:var(--ink-3);margin-top:10px}
```

## 组件速查

每页结构固定为 `<section class="slide"><header class="s-header ...">…</header><main class="s-main ...">…</main><footer class="s-footer ...">…</footer></section>`。

### 页头 class（header 用一个或两个）
- `deco-line`：标题前一条主色短竖线（常规内容页最常用）
- `deco-dot`：标题前一个圆点
- `deco-slash`：标题前「//」
- `deco-capsule`：kicker 做成浅底胶囊（配 `deco-rule` 最好，适合封面/章节首页）
- `deco-rule`：页头下方加一条主色短横条（可与上面任一个叠加）

结构固定为 `<div class="s-title-block"><div class="s-kicker">编号或栏目名</div><h1 class="s-title">陈述句标题</h1></div>`，kicker 不能省略。

### 主体容器（main 必须指定一种骨架）
- `m-single`：单栏纵向堆叠，可混合任意组件
- `m-two-col`：左右两栏 `<div class="col">…</div>`（`.col.figure` 用于图/表一侧）
- `m-media`：左图右文，`.media` 放 `<svg>` / 表格 / 图组件，`.text` 放文字
- `m-cards-3`：三张 `<article class="card-3">`，每张含 `.c-num`（如 FINDING 01）、`h3`、`p`

### 内容组件（按信息形态选，可任意组合）
- 文字：`<p class="s-lead">` 导语 + `<ul class="s-points">` 要点列表（li 内用 `<b>` 加粗关键词）
- 强调：`<div class="callout">` + `h3` + `p`（本页结论块）
- 表格：`<table class="s-table">`，`td.k` 为行首标签，`tr.hl` 高亮关键行
- 指标卡：`<dl class="s-metrics" style="--cols:4">`，每项 `<div><dt>名称</dt><dd>数值</dd></div>`
- 竖向条形：`<div class="s-bars">` 内 `<div><i style="height:65%"></i><span>标签</span></div>`（柱高按百分比）
- 横向条形：`<div class="s-bars horiz">`，每行 `<div><span>标签</span><i style="width:65%"></i></div>`
- 时间轴：`<div class="s-timeline" style="--cols:4">`，每段 `<div><div class="t-when">2024</div><div class="t-what">阶段名</div><div class="t-desc">说明</div></div>`
- 流程条：`<ol class="s-flow">` 内 `<li>步骤<em>说明</em></li>`（当前环节加 `on`）
- 分层/技术路线：`<div class="s-layers">`，`.layer-name` 层名 + `.layer-cells` 四宫格 `<div><b>单元</b>说明</div>`
- 示意图：`<div class="s-figure"><svg viewBox="0 0 420 300">…</svg></div>` + `<div class="s-caption">图注</div>`

### 用户配图（data-slot 占位）
用户在大纲页给某页挂了图时，prompt 会写明每张图的位置。**占位结构固定，真实图片由程序填进去**，不要自己写 `<img src>`：

```html
<figure data-slot="img1"><img alt="一句话描述" /><figcaption>图注</figcaption></figure>
```

位置怎么排：

- **左侧 / 右侧**：`m-media` 已经就是「一边图、一边文」，把 `<figure>` 放进 `.media` 或 `.text` 即可。
- **上方 / 下方**：`m-single` 里纵向排，图那块写 `style="flex:0 0 45%"`。
- **大图**：`m-two-col` 给图侧 `flex:2`、说明侧 `flex:1`，图上配一行 `s-caption`；不要整页只剩图。

### 页脚 class（footer 必须三选一）
- `f-takeaway`：本页一句话结论（有数据或判断的完整句子，不是口号）
- `f-meta`：汇报名称或作者/机构等元信息
- `f-ref`：本页引用的文献或数据来源（学术汇报优先用这个或 `f-takeaway`）

结构固定为 `<div class="f-left">…</div><div class="f-page">01 / 12</div>`，页码必须是「两位数页码 / 总页数」。

### 密度红线
- main 里至少 3 个独立信息点；禁止只有标题 + 两三行字就收尾的页面。
- 标题（`h1.s-title`）写本页的具体结论或主张，不是栏目名；栏目名放进 kicker。
- 每条要点必须带具体信息（数据、方法、条件或结论），不写「具有重要意义」「值得关注」这类空话。
- 相邻两页的版式骨架不要连续重复。

## 范例页

```html
<section class="slide">
  <header class="s-header deco-line">
    <div class="s-title-block">
      <div class="s-kicker">研究汇报 · 肿瘤免疫</div>
      <h1 class="s-title">肿瘤相关巨噬细胞促进血管生成的机制</h1>
    </div>
  </header>
  <main class="s-main m-two-col">
    <div class="col">
      <ul class="s-points">
        <li><b>VEGF-A 分泌</b>：M2 型 TAM 上调 HIF-1α，驱动血管内皮增殖</li>
        <li><b>免疫抑制</b>：IL-10 抑制 CD8⁺ T 细胞浸润</li>
        <li><b>基质重塑</b>：MMP-9 降解基底膜，促内皮出芽</li>
      </ul>
    </div>
    <div class="col">
      <div class="callout">
        <h3>干预切入点</h3>
        <p>靶向 CSF1R 清除 TAM，可降低 VEGF-A 水平并恢复 CD8⁺ T 细胞功能。</p>
      </div>
    </div>
  </main>
  <footer class="s-footer f-takeaway">
    <div class="f-left">TAM 是促血管生成回路的核心节点</div>
    <div class="f-page">01 / 12</div>
  </footer>
</section>
```

```html
<section class="slide">
  <header class="s-header deco-capsule deco-rule">
    <div class="s-title-block">
      <div class="s-kicker">02 / 实验设计</div>
      <h1 class="s-title">CSF1R 阻断与血管生成抑制的联合策略</h1>
    </div>
  </header>
  <main class="s-main m-media">
    <div class="media">
      <svg viewBox="0 0 420 300" fill="none" stroke="#0C8A72" stroke-width="2">
        <rect x="70" y="110" width="90" height="70" rx="8" fill="#F1F7F4" />
        <rect x="260" y="40" width="90" height="70" rx="8" fill="#F1F7F4" />
        <rect x="260" y="180" width="90" height="70" rx="8" fill="#F1F7F4" />
        <path d="M160 145h100M260 75c-40 0-50 40-60 60M260 215c-40 0-50-40-60-60" />
        <circle cx="215" cy="145" r="7" fill="#C9603B" stroke="none" />
      </svg>
    </div>
    <div class="text">
      <ul class="s-points">
        <li><b>分组</b>：对照组、CSF1R 单药、联合组，各 n=12</li>
        <li><b>终点</b>：微血管密度、VEGF-A 水平、CD8⁺ 浸润比例</li>
        <li><b>统计</b>：单因素方差分析，事后 Tukey 检验</li>
      </ul>
    </div>
  </main>
  <footer class="s-footer f-meta">
    <div class="f-left">PromptAtlas · 学术汇报模板</div>
    <div class="f-page">02 / 12</div>
  </footer>
</section>
```

```html
<section class="slide">
  <header class="s-header deco-dot">
    <div class="s-title-block">
      <div class="s-kicker">03 / 主要发现</div>
      <h1 class="s-title">三个层面的微环境重塑</h1>
    </div>
  </header>
  <main class="s-main m-cards-3">
    <article class="card-3">
      <div class="c-num">FINDING 01</div>
      <h3>血管生成</h3>
      <p>VEGF-A 分泌量在联合组下降 62%，微血管密度同步降低。</p>
    </article>
    <article class="card-3">
      <div class="c-num">FINDING 02</div>
      <h3>免疫浸润</h3>
      <p>CD8⁺ T 细胞比例恢复至对照组的 1.8 倍，IFN-γ 上升。</p>
    </article>
    <article class="card-3">
      <div class="c-num">FINDING 03</div>
      <h3>基质降解</h3>
      <p>MMP-9 活性下降 45%，基底膜完整性明显改善。</p>
    </article>
  </main>
  <footer class="s-footer f-ref">
    <div class="f-left">1. Cassetta L, Pollard JW. Nat Rev Cancer, 2018. 2. Lin EY, et al. Cancer Res, 2006.</div>
    <div class="f-page">03 / 12</div>
  </footer>
</section>
```

```html
<section class="slide">
  <header class="s-header deco-line">
    <div class="s-title-block">
      <div class="s-kicker">04 / 结果 · 三组对照</div>
      <h1 class="s-title">联合组在三个终点上均优于单药</h1>
    </div>
  </header>
  <main class="s-main m-single">
    <table class="s-table">
      <tr><th>指标</th><th>对照组</th><th>CSF1R 单药</th><th>联合组</th><th>变化</th></tr>
      <tr><td class="k">微血管密度（个/mm²）</td><td>42.1 ± 3.2</td><td>31.5 ± 2.8</td><td>18.7 ± 2.1</td><td>−56%</td></tr>
      <tr class="hl"><td class="k">VEGF-A（pg/mL）</td><td>318 ± 24</td><td>226 ± 19</td><td>121 ± 15</td><td>−62%</td></tr>
      <tr><td class="k">CD8⁺ 浸润比例（%）</td><td>12.4</td><td>15.8</td><td>22.3</td><td>+80%</td></tr>
    </table>
    <dl class="s-metrics" style="--cols:3">
      <div><dt>联合组肿瘤体积抑制率</dt><dd>71%</dd></div>
      <div><dt>统计显著性</dt><dd>p&lt;0.001</dd></div>
      <div><dt>样本量</dt><dd>n=12</dd></div>
    </dl>
  </main>
  <footer class="s-footer f-takeaway">
    <div class="f-left">三终点同步改善，提示联合策略作用于血管与免疫两条通路</div>
    <div class="f-page">04 / 12</div>
  </footer>
</section>
```

```html
<section class="slide">
  <header class="s-header deco-line">
    <div class="s-title-block">
      <div class="s-kicker">05 / 结果 · 速率对比</div>
      <h1 class="s-title">位阻是速率差异的首要变量</h1>
    </div>
  </header>
  <main class="s-main m-media">
    <div class="media">
      <figure data-slot="img1"><img alt="三种配体的结构与初始速率" /><figcaption>三种配体的结构与其初始速率（用户提供）</figcaption></figure>
    </div>
    <div class="text">
      <ul class="s-points">
        <li><b>L1</b>：92% 转化率，2 小时完成</li>
        <li><b>L3</b>：41% 转化率，需 12 小时</li>
        <li><b>判断</b>：位阻增大后还原消除受阻</li>
      </ul>
    </div>
  </main>
  <footer class="s-footer f-takeaway">
    <div class="f-left">位阻差异可解释主要趋势，仍需对照实验分离电子效应</div>
    <div class="f-page">05 / 12</div>
  </footer>
</section>
```
