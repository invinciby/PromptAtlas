<!-- canvas: 960x540 -->
# 汇报版（栅格）

浅蓝栅格体系，960×540 画布上做「面板 + 栅格」的紧凑排布，适合答辩、评审、科技成果汇报这类信息量大又要视觉整洁的场合。
典型特征：页头左侧竖条 + 斜纹装饰 + 粗底线；正文用 `.panel` 面板分块，`stack`/`split`/`cards` 控制纵向与横向栅格；
强调色为红，用 `.emphasis`、`.callout strong`、`.slide-note.strong` 标出关键结论。

## 排版约束（硬性）

- 画布 960×540，`.slide-content` 内边距 18/24/21px，页头 `.slide-heading` 连边框约 50px，**正文 `.slide-body` 实际可用高度约 440px**。
- 纵向排布必须用 `.stack` 的修饰类（`stack-top` = 上方自动高 + 下方撑满；`stack-halves` = 上下等分；`stack-both` = 三段），**不要自己给 `.slide-body` 写 height**，栅格行高由类控制。
- `.stack-top` 里**第一个子元素自动高度、第二个撑满**——所以说明条/结论条放第一个，表格或图放第二个；顺序反过来会让说明条被拉成一整块空白。
- `.results-table{height:100%}` 会撑满所在行：表格 4–6 行最合适，超过 7 行字号会显得挤。
- 字号已定（正文 13px、标题 28px）：**不要覆盖 `.slide`、`body`、`:root`，不要用 font-size 去「腾地方」**。内容放不下就删字或换版式。
- 末页/封面用 `.slide-canvas.cover` 或 `.promo`，它们自带居中布局，不要在里面再套 `.slide-body`。

## 基础样式

```css
:root{--blue:#0b4fa1;--navy:#124281;--bright:#2873c5;--pale:#eef6ff;--line:#b4cde7;--ink:#213347;--muted:#526984;--red:#a92020;--serif:"Songti SC",STSong,SimSun,serif;--sans:"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif}
*{box-sizing:border-box}
.slide{position:relative;width:960px;height:540px;overflow:hidden;background:#fff;color:var(--ink);font-family:var(--sans)}
.slide-canvas{position:absolute;inset:0 auto auto 0;width:960px;height:540px;overflow:hidden;isolation:isolate}
.slide-canvas :where(h2,h3,h4,p,dl,dd,figure,ol,ul){margin:0}
.slide-content{display:grid;grid-template-rows:auto minmax(0,1fr);gap:14px;padding:18px 24px 21px;background:linear-gradient(150deg,#fff 44%,#f3f8fd)}
.slide-heading{position:relative;display:flex;align-items:center;gap:13px;min-height:44px;padding:0 105px 8px 0;color:var(--blue);border-bottom:3px solid var(--blue)}
.slide-heading::before{content:"";width:9px;height:34px;flex:none;background:linear-gradient(#2873c5,#0b4fa1)}
.slide-heading::after{content:"";position:absolute;right:8px;bottom:-3px;width:82px;height:13px;transform:skewX(-34deg);background:repeating-linear-gradient(90deg,#c9def1 0 3px,transparent 3px 9px)}
.slide-heading h2{font-size:28px;line-height:1.15}
.section-number{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}
.slide-body,.stack,.split,.cards,.panel,.figure-grid,.service-list{display:grid;min-width:0;min-height:0;gap:10px}
.slide-body,.stack{align-content:stretch}
.stack-top{grid-template-rows:auto minmax(0,1fr)}
.stack-bottom{grid-template-rows:minmax(0,1fr) auto}
.stack-both{grid-template-rows:auto minmax(0,1fr) auto}
.stack-halves{grid-template-rows:repeat(2,minmax(0,1fr))}
.stack-figure{grid-template-rows:minmax(0,1fr) auto}
.split{grid-template-columns:repeat(2,minmax(0,1fr))}
.split-profile{grid-template-columns:.74fr 1fr 1.12fr}
.split-sidebar{grid-template-columns:1fr 2fr}
.split-brief{grid-template-columns:1fr 1.06fr}
.split-photos{grid-template-columns:.75fr 1.3fr}
.split-conditions{grid-template-columns:1.3fr 1fr}
.cards{grid-template-columns:repeat(3,minmax(0,1fr))}
.cards.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.cards.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.panel{border:1px solid var(--line);border-radius:4px;background:#ffffffec;overflow:hidden;padding:10px;align-content:start;gap:8px}
.panel.grow{grid-template-rows:auto minmax(0,1fr);align-content:stretch}
.panel-heading{padding:4px 8px;border-radius:2px;background:linear-gradient(90deg,var(--blue),var(--bright));color:#fff;font-size:15px;font-weight:650;line-height:1.25}
.panel p,.points{font-size:13px;line-height:1.46}
.points{display:grid;gap:4px;padding-left:18px}
.points li::marker{color:var(--blue)}
.media-slot{display:grid;place-items:center;min-width:0;min-height:40px;border:1px dashed #a1bcda;border-radius:4px;background:repeating-linear-gradient(-45deg,#f5f9fe 0 10px,#edf5fd 10px 20px);color:var(--muted);font-size:13px;font-weight:600;text-align:center;padding:8px}
.media-slot.compact{font-size:11px;min-height:34px}
.figure-grid{grid-auto-flow:column;grid-auto-columns:1fr;min-height:50px}
.figure-grid.vertical{grid-auto-flow:row;grid-auto-rows:1fr}
.figure-entry{display:grid;grid-template-rows:minmax(0,1fr) auto;min-height:0;gap:5px}
.figure-entry figcaption{font-size:12px;line-height:1.3;color:var(--blue);text-align:center}
.callout{display:flex;align-items:flex-start;gap:8px;min-width:0;border:1px solid var(--line);padding:7px 10px;background:linear-gradient(105deg,#eff6ff,#f9fcff);font-size:14px;line-height:1.43}
.callout strong{color:var(--blue);flex:none}
.emphasis{color:var(--red)}
.slide-note{padding:7px 10px;border-left:3px solid var(--blue);background:#edf5ff;color:var(--navy);font-size:13px;line-height:1.4}
.slide-note.strong{color:var(--red);border-color:var(--red)}
.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;overflow:hidden;border:1px solid var(--line);background:var(--line);border-radius:4px;text-align:center}
.metrics div{display:flex;flex-direction:column-reverse;padding:9px 4px;background:#fff}
.metrics dt{color:var(--ink);font-size:14px;font-weight:650}
.metrics dd{color:var(--red);font-size:27px;font-weight:800;line-height:1.2}
.profile{grid-template-rows:minmax(0,1fr) auto auto}
.profile h3,.profile p{text-align:center}
.profile h3{font-size:20px;color:var(--blue)}
.timeline{display:grid;gap:6px;padding:0;align-content:stretch;list-style:none}
.timeline li{border-left:2px solid var(--line);padding:5px 0 5px 8px;min-height:44px}
.timeline time{display:inline-block;margin-right:6px;font-size:12px;color:var(--blue);font-weight:650}
.timeline b{font-size:13px;color:var(--red)}
.timeline p{margin-top:3px}
.pills{display:grid;gap:6px;padding:0;list-style:none}
.pill,.label-plate{display:grid;place-items:center;padding:5px 8px;border:1px solid var(--line);background:var(--pale);color:var(--blue);text-align:center;font-size:13px;line-height:1.35}
.pill{border-radius:100px}
.flow{display:flex;align-items:stretch;gap:19px;padding:0;list-style:none}
.flow li{position:relative;flex:1;min-width:0;display:grid;place-items:center;text-align:center;padding:6px;color:var(--blue);border:1px solid var(--line);background:var(--pale);font-size:13px;font-weight:650}
.flow li+li::before{content:"";position:absolute;left:-15px;top:calc(50% - 4px);width:8px;height:8px;border-top:2px solid var(--bright);border-right:2px solid var(--bright);transform:rotate(45deg)}
.equation{text-align:center;color:var(--red);font-size:17px;font-weight:700}
.method-grid{display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr))}
.method-grid>div{padding:8px;background:#f3f8fd;border:1px solid var(--line);font-size:13px}
.method-grid b{color:var(--blue)}
.mini-layers{display:grid;gap:4px;padding:0;list-style:none}
.mini-layers li{padding:3px 9px;text-align:center;border:1px solid var(--line);color:var(--blue);background:#e8f2fb;font-size:12px}
.mini-layers li:nth-child(even){background:#f6faff}
.ring-diagram{display:grid;grid-template-columns:repeat(3,1fr);grid-template-areas:". top ." "left middle right" ". bottom .";gap:5px;align-items:center;text-align:center}
.ring-diagram>:nth-child(1){grid-area:top}
.ring-diagram>:nth-child(2){grid-area:left}
.ring-diagram>:nth-child(3){grid-area:middle;color:var(--red)}
.ring-diagram>:nth-child(4){grid-area:right}
.ring-diagram>:nth-child(5){grid-area:bottom}
.member-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.member{display:grid;gap:5px;text-align:center;font-size:12px}
.member b{color:var(--blue)}
.team-row{min-height:77px}
.policy-list{display:grid;gap:7px}
.policy-item{display:grid;grid-template-columns:36px 1fr;gap:8px;padding:7px 9px;border:1px solid var(--line);border-radius:3px;background:var(--pale)}
.policy-item span{width:29px;height:29px;display:grid;place-items:center;border-radius:50%;color:#fff;background:var(--blue);font-size:12px}
.policy-item h3{color:var(--red);font-size:14px}
.policy-item p{margin-top:2px;font-size:13px;line-height:1.4}
.results-table{width:100%;height:100%;table-layout:fixed;border-collapse:collapse;background:#fff;text-align:center;font-size:13px}
.results-table th{color:#fff;background:var(--blue)}
.results-table :is(th,td){border:1px solid var(--line);padding:4px}
.results-table tbody tr:nth-child(even){background:#f0f5fa}
.results-table tbody .highlight{color:var(--red);background:#fff1f1}
.cover,.outline,.promo{text-align:center;background:linear-gradient(150deg,#fff,#edf3f8 58%,#fff)}
.cover::before,.outline::before,.promo::before{position:absolute;z-index:-1;inset:-170px -70px 195px;content:"";transform:rotate(-13deg);border-radius:0 0 48% 42%;background:repeating-linear-gradient(147deg,#f3f7fb 0 42px,#fbfdff 56px 88px)}
.cover{display:grid;justify-items:center;grid-template-rows:auto 1fr auto auto;gap:17px;padding-top:46px}
.cover-kicker{width:57%;padding:5px;color:#1c2838;font-size:18px;font-weight:700;background:linear-gradient(90deg,transparent,#e8edf3,transparent)}
.cover-title{align-self:center;font:700 65px/1.27 var(--serif);color:var(--blue);letter-spacing:.025em}
.cover-person{width:91%;margin-bottom:36px;background:linear-gradient(90deg,transparent,var(--blue) 20% 80%,transparent) center / 100% 1px no-repeat}
.cover-person strong{display:inline-block;padding:5px 25px;border-radius:30px;background:var(--blue);color:#fff;font-size:23px}
.cover-institutions{display:flex;width:100%;min-height:96px;padding:12px 23px;align-items:center;justify-content:space-evenly;background:repeating-linear-gradient(124deg,#ffffff13 0 1px,transparent 1px 17px),linear-gradient(100deg,#0b66bc,#083b7b);color:#fff;font-size:15px}
.cover-institutions span+span{border-left:1px solid #ffffff90;padding-left:14px}
.outline{display:grid;grid-template-rows:auto auto;gap:45px;padding:44px 65px 0;align-content:start}
.outline-title{display:flex;align-items:center;justify-content:center;gap:18px;padding-bottom:18px;color:var(--blue);font:700 47px var(--serif);border-bottom:1px solid var(--line)}
.outline-title::before,.outline-title::after{content:"";width:27px;height:37px;transform:skewX(-25deg);background:repeating-linear-gradient(90deg,#b6cce3 0 3px,transparent 3px 8px)}
.outline-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:30px 80px;padding:0;list-style:none}
.outline-grid li{position:relative;min-height:83px;display:flex;align-items:center;gap:15px;padding:11px 18px;color:#607890;border:1px solid var(--line);border-radius:5px;background:#fff}
.outline-grid li span{color:#607e9e;padding-right:14px;border-right:1px solid var(--line);font-size:32px}
.outline-grid li strong{font-size:24px}
.outline-grid li::after{position:absolute;content:"";width:59px;height:3px;bottom:-1px;left:50%;transform:translateX(-50%);background:#abc3dc}
.outline-grid .active{color:var(--ink);border-color:#85aed6}
.outline-grid .active span{color:var(--blue)}
.outline-grid .active::after{background:var(--blue)}
.outline-wave{position:absolute;z-index:-1;left:-8%;bottom:-106px;width:116%;height:180px;background:linear-gradient(105deg,var(--bright),var(--navy));border-radius:56% 46% 0 0;transform:rotate(-4deg)}
```

## 组件速查

画布固定 960×540。每页骨架：

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">2.1</span><h2>陈述句标题</h2></header>
    <div class="slide-body"> … </div>
  </div>
</section>
```

`.slide-canvas` 是画布修饰器，常用 `slide-content`（标准内容页）、`cover`（封面）、`outline`（提纲页）。

### 纵向栅格（`.stack` 的修饰）
- `stack-top`：上自动高度 + 下撑满
- `stack-bottom`：上撑满 + 下自动
- `stack-both`：上/中/下三段
- `stack-halves`：上下两等分
- `stack-figure`：图撑满 + 图注在下

### 横向栅格（`.split` 的修饰）
- `split`：1:1；`split-sidebar`：1:2；`split-brief`：1:1.06；`split-profile`：.74:1:1.12（三栏）
- `cards`：三栏面板；`cards.two`、`cards.four` 为两栏/四栏

### 按信息形态选组件
- 指标数字 → `<dl class="metrics">`，每项 `<div><dt>指标名</dt><dd>数值</dd></div>`（红色大数字）
- 分块说明 → `<article class="panel">` + `<h3 class="panel-heading">` + `<p>` / `<ul class="points">`
- 结论强调 → `<aside class="callout"><strong>关键词</strong><p>说明</p></aside>`
- 页内提示 → `<p class="slide-note">`，重要时 `slide-note strong`（红色）
- 表格 → `<table class="results-table">`，表头 `th`，关键行 `tr.highlight`
- 流程 → `<ol class="flow"><li>环节</li><li>环节</li></ol>`（自动带箭头）
- 时间线 → `<ol class="timeline"><li><time>2024.09</time><b>阶段</b><p>说明</p></li></ol>`
- 标签组 → `<ul class="pills"><li class="pill">标签</li></ul>`；`label-plate` 为方角版
- 分层结构 → `<ol class="mini-layers"><li>层</li>…</ol>`
- 环形关系 → `<div class="ring-diagram"><span>上</span><span>左</span><span>中心</span><span>右</span><span>下</span></div>`
- 方法对比 → `<div class="method-grid"><div><b>方法</b>说明</div>…</div>`
- 编号条目 → `<div class="policy-list"><div class="policy-item"><span>01</span><div><h3>标题</h3><p>说明</p></div></div></div>`
- 图位 → `<div class="media-slot">图注文字</div>`（占位框）；有真实数据时请用内联 `<svg>` 自绘图表替代
- 封面 → `.slide-canvas.cover`：`cover-kicker` + `cover-title` + `cover-person` + `cover-institutions`
- 提纲 → `.slide-canvas.outline`：`outline-title` + `outline-grid`（每项 `<li><span>01</span><strong>章节</strong></li>`，当前章节加 `active`）

### 用户配图（data-slot 占位）
用户在大纲页给某页挂了图时，prompt 会写明每张图的位置。**占位结构固定，真实图片由程序填进去**，不要自己写 `<img src>`：

```html
<figure data-slot="img1"><img alt="一句话描述" /><figcaption>图注</figcaption></figure>
```

位置怎么排（用 `.split` 修饰类，栅格会自动分好）：

- **左侧 / 右侧**：`.split.split-photos`（`.75fr 1.3fr`）或 `.split.split-brief`，图那侧放 `<figure>`，文字那侧放 `.panel`。
- **上方 / 下方**：用 `.stack` + `grid-template-rows:auto minmax(0,1fr)`（图上文下）或反过来（上文下图）。
- **大图**：`.split` 给图侧 `2fr`、说明侧 `260px`，图上加一行 `.figure-entry figcaption`；不要整页只剩图。

## 范例页

```html
<section class="slide">
  <div class="slide-canvas cover">
    <p class="cover-kicker">2026 年度国家科技进步奖 · 项目答辩</p>
    <h2 class="cover-title">海上漂浮式光伏平台<br>结构设计与实证研究</h2>
    <div class="cover-person"><strong>申请人：张科研</strong></div>
    <footer class="cover-institutions"><span>科研大学海洋能源实验室</span><span>中国科研技术大学</span><span>中国科学院新能源研究所</span></footer>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">1.2</span><h2>科研获奖及论文成果</h2></header>
    <div class="slide-body"><div class="stack stack-top">
      <dl class="metrics"><div><dt>纵向课题</dt><dd>12 项</dd></div><div><dt>企业合作项目</dt><dd>30 余项</dd></div><div><dt>授权发明专利</dt><dd>18 项</dd></div><div><dt>发表论文</dt><dd>50 余篇</dd></div></dl>
      <div class="split split-brief">
        <div class="stack stack-halves">
          <article class="panel"><h3 class="panel-heading">科研获奖</h3><ul class="points"><li>中国可再生能源学会科技进步一等奖</li><li>海洋工程科学技术奖二等奖</li><li>省级青年科技奖</li></ul></article>
          <article class="panel"><h3 class="panel-heading">代表性论文</h3><ul class="points"><li>浮式光伏平台水动力响应研究，2024</li><li>海上光伏锚泊系统优化设计，2025</li><li>OFPV 结构疲劳寿命评估，2025</li></ul></article>
        </div>
        <div class="figure-grid">
          <figure class="figure-entry"><div class="media-slot">期刊封面</div><figcaption>Applied Energy</figcaption></figure>
          <figure class="figure-entry"><div class="media-slot">实验装置</div><figcaption>波浪水池试验</figcaption></figure>
          <figure class="figure-entry"><div class="media-slot">实证平台</div><figcaption>海上示范电站</figcaption></figure>
        </div>
      </div>
    </div></div>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">2.2</span><h2>关键科学问题</h2></header>
    <div class="slide-body"><div class="stack stack-both">
      <div class="stack">
        <aside class="callout"><strong>研究目标</strong><p>揭示波浪—浮体—锚泊耦合作用下平台的动力响应规律，建立面向 20 年服役期的结构安全评价方法。</p></aside>
        <p class="slide-note">浮体在非线性波浪中的运动幅值直接决定组件受力与发电效率。</p>
      </div>
      <div class="cards">
        <figure class="figure-entry"><div class="media-slot">水动力仿真结果</div><figcaption>不同波高下平台垂荡响应曲线</figcaption></figure>
        <figure class="figure-entry"><div class="media-slot">锚泊布置图</div><figcaption>六点对称锚泊系统平面布置</figcaption></figure>
        <article class="panel"><ul class="pills"><li class="pill">垂荡</li><li class="pill">横摇</li><li class="pill">锚链张力</li><li class="pill">疲劳损伤</li><li class="pill">结构共振</li></ul></article>
      </div>
      <p class="slide-note">现有规范主要针对固定式海上平台，浮式光伏缺少可用的设计准则。</p>
    </div></div>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">3.1</span><h2>技术路线分为四个阶段</h2></header>
    <div class="slide-body"><div class="stack stack-top">
      <ol class="flow"><li>概念设计</li><li>水池试验</li><li>数值标定</li><li>海上实证</li></ol>
      <div class="split">
        <article class="panel grow"><h3 class="panel-heading">前期：结构与水动力</h3>
          <ol class="timeline">
            <li><time>2024.03</time><b>方案冻结</b><p>确定四浮体环形布置方案，排水量 320 t。</p></li>
            <li><time>2024.09</time><b>水池试验</b><p>完成 1:30 缩尺模型试验，垂荡幅值误差 8%。</p></li>
          </ol>
        </article>
        <article class="panel grow"><h3 class="panel-heading">后期：实证与评价</h3>
          <ol class="timeline">
            <li><time>2026.05</time><b>并网实证</b><p>500 kW 平台并网，连续运行 12 个月。</p></li>
            <li><time>2027.06</time><b>标准草案</b><p>形成浮式光伏结构设计导则初稿。</p></li>
          </ol>
        </article>
      </div>
      <p class="slide-note strong">关键节点：2026 年底前完成实证平台全功率运行验证。</p>
    </div></div>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">4.2</span><h2>研究工作条件</h2></header>
    <div class="slide-body"><div class="stack stack-both">
      <div class="policy-list">
        <div class="policy-item"><span>01</span><div><h3>示范项目准入</h3><p>国家级智能光伏试点要求组件转换效率 ≥25%，推动高效技术落地。</p></div></div>
        <div class="policy-item"><span>02</span><div><h3>地方补贴</h3><p>沿海省份对海上光伏项目按 0.2–0.4 元/瓦补贴，优先支持实证平台。</p></div></div>
      </div>
      <article class="panel grow"><h3 class="panel-heading">人才团队：跨学科研发力量</h3>
        <div class="figure-grid">
          <figure class="figure-entry"><div class="media-slot">波浪水池</div><figcaption>海洋工程试验水池</figcaption></figure>
          <figure class="figure-entry"><div class="media-slot">数值平台</div><figcaption>高性能计算集群</figcaption></figure>
          <figure class="figure-entry"><div class="media-slot">实证基地</div><figcaption>海上光伏实证电站</figcaption></figure>
        </div>
      </article>
      <p class="slide-note">研究需硬件、算法、资金、人才与政策全要素支撑，已具备完整条件。</p>
    </div></div>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">5.1</span><h2>三种平台方案的关键指标对比</h2></header>
    <div class="slide-body"><div class="stack stack-top">
      <p class="slide-note strong">环形四浮体在动力响应与造价之间取得平衡，选定为本项目方案。</p>
      <table class="results-table">
        <thead><tr><th>指标</th><th>单浮体</th><th>环形四浮体</th><th>桁架式</th></tr></thead>
        <tbody>
          <tr><td>垂荡幅值（m）</td><td>1.42</td><td>0.68</td><td class="highlight">0.51</td></tr>
          <tr><td>锚链最大张力（kN）</td><td>820</td><td class="highlight">610</td><td>735</td></tr>
          <tr><td>单位造价（元/W）</td><td class="highlight">2.8</td><td>3.1</td><td>3.9</td></tr>
          <tr><td>施工难度</td><td>低</td><td>中</td><td>高</td></tr>
        </tbody>
      </table>
    </div></div>
  </div>
</section>
```

```html
<section class="slide">
  <div class="slide-canvas slide-content">
    <header class="slide-heading"><span class="section-number">3.2</span><h2>波浪水池试验与数值结果一致</h2></header>
    <div class="slide-body"><div class="stack stack-top">
      <p class="slide-note">缩尺 1:30 模型在三种波高下的垂荡幅值与仿真偏差均在 8% 以内。</p>
      <div class="split split-photos">
        <div class="stack">
          <article class="panel"><h3 class="panel-heading">试验设置</h3><ul class="points"><li>波高 1.5 / 2.5 / 3.5 m</li><li>周期 6–10 s 扫频</li><li>六点锚泊对称布置</li></ul></article>
          <article class="panel grow"><h3 class="panel-heading">结论</h3><p>垂荡响应峰值出现在 8 s 附近，与仿真预测的共振区间一致。</p></article>
        </div>
        <figure data-slot="img1"><img alt="垂荡幅值随周期变化曲线" /><figcaption>实测与仿真的垂荡传递函数对比（用户提供）</figcaption></figure>
      </div>
    </div></div>
  </div>
</section>
```
