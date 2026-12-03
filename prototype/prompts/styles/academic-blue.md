<!-- canvas: 1280x720 -->
# 学术科技专业（蓝）

深蓝 + 红色强调的学术科技汇报风格，信息密度高、结构严谨，适合课题进展、成果汇报、项目答辩。
典型特征：页头深蓝竖块 + 渐变细分隔线；正文用「导语条 → 图/表/结构 → 底部结论条」三层；
擅长用表格、矩阵、甘特图、时间轴、流程条、分层结构承载内容，而不是堆文字。

## 排版约束（硬性）

这些尺寸是样式表里写死的，你按这个来控制内容量，否则一定溢出或重叠：

- 页头标题 `.tt` 占顶部 18–72px，`.tl` 分隔线在 76px。
- 主体 `.body` 从 92px 到 720−24px，**实际可用高度约 604px、宽度 1164px**，内容全部塞进这个框。
- 底部结论 `.concl` 是**绝对定位**在 `.body` 最底部的，高约 45px。用了 `.concl`，前面内容的高度上限就是 **545px**，必须留出这块空间，否则被红条盖住。
- `.pn` 固定右下角，不占版式空间，但正文不要写到它下面。
- 容量上限（超了就会挤成一团）：`table.tb` 最多 9 行；`.gantt` 最多 5 行；`.tlx` 时间轴最多 4 段且每段说明不超过 30 字；`.flw` 最多 5 环；`.ly` 最多 4 层。
- `.pg3` 是固定 430px 高的三栏，栏内文字每条不超过 2 行。
- 字号、颜色、边框已经定死：**不要覆盖 `.slide`、`body`、`:root`，不要改 font-size 去「腾地方」**。内容放不下就删字、换组件，不是缩字号。
- 需要两栏时用行内 `style="display:grid;grid-template-columns:…;gap:…"` 自建网格，这是这套风格允许且常用的做法。

## 基础样式

```css
:root{--navy:#1f3a8a;--blue:#2c5fc4;--blue2:#4a86e8;--lb:#eaf1fb;--lb2:#d6e4f7;--red:#c00000;--org:#c55a11;--orgl:#fbe3d3;--ink:#1a1a1a;--ink2:#333;--ink3:#666}
*{box-sizing:border-box;margin:0;padding:0}
.slide{position:relative;width:1280px;height:720px;background:#fff;overflow:hidden;color:var(--ink);font-family:"微软雅黑","Microsoft YaHei","PingFang SC",sans-serif;font-size:17px}
.tt{position:absolute;left:0;top:18px;right:0;height:54px;display:flex;align-items:center}
.tt::before{content:"";width:12px;height:42px;background:var(--navy);margin:0 18px 0 22px;flex:0 0 auto}
.tt h1{font-size:31px;font-weight:800;color:var(--navy);letter-spacing:.5px;white-space:nowrap}
.tl{position:absolute;left:22px;right:22px;top:76px;height:3px;background:linear-gradient(90deg,var(--navy),var(--blue2) 60%,#cfe0fa)}
.pn{position:absolute;right:24px;bottom:10px;font-family:"Times New Roman";font-size:17px;color:#888}
.body{position:absolute;left:58px;right:58px;top:92px;bottom:24px}
.lead{background:linear-gradient(180deg,#f3f6fb,#e9eef6);border-left:7px solid var(--navy);box-shadow:0 2px 6px rgba(0,0,0,.16);padding:11px 18px;font-size:19px;line-height:1.6;font-weight:700;color:#111}
.lead.o{border-left-color:#e07b39;background:linear-gradient(180deg,#fdf6f1,#f8ece3)}
.lead em{font-style:normal;color:var(--red)}
.concl{position:absolute;left:0;right:0;bottom:0;background:#f2f2f2;border-left:4px solid var(--red);padding:8px 14px;font-size:17.5px;line-height:1.55;color:var(--red)}
.concl.box{background:#fff;border:2px solid #d9d9d9;border-left:4px solid var(--red);color:#111}
.concl b{color:var(--red)}
.h{display:flex;align-items:center;gap:8px;color:var(--red);font-weight:800;font-size:20px;margin-top:10px}
.h::before{content:"";width:14px;height:14px;border:3px solid var(--red);flex:0 0 auto}
.h span{color:#111;font-weight:700}
ul.d{padding-left:48px;font-size:17px;line-height:1.6;color:var(--ink2)}
ul.d li{margin-top:3px}
ul.d b{color:#111}
.pb{border:1.5px dashed #6d8fd0;border-radius:6px;padding:10px 12px}
.pa{border:1.5px solid #b8c7e3;border-radius:6px;background:#fff}
.ph{color:#fff;font-weight:800;text-align:center;font-size:18.5px;padding:5px;border-radius:4px;background:var(--blue2)}
.ph.g{background:#8c8c8c}.ph.n{background:var(--navy)}.ph.m{background:#5b7fc7}
.chip{border:1.5px solid #d0d0d0;border-radius:6px;padding:4px 10px;font-size:15.5px;font-weight:700;background:#fff;box-shadow:0 2px 3px rgba(0,0,0,.12);margin-top:8px}
.chip.b{border-color:#bcd3f5;background:#e8f1fd;color:var(--navy)}
.cap{text-align:center;font-weight:800;font-size:15px;margin-top:4px}
img.fig{display:block;max-width:100%;max-height:100%;object-fit:contain;margin:0 auto}
.fbox{border:1.5px solid #d6dbe4;border-radius:8px;padding:6px;display:flex;align-items:center;justify-content:center}
.prob{display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:center;border:1.5px solid #b8c7e3;border-radius:6px;padding:9px 14px}
.prob .k{background:var(--orgl);color:var(--org);font-size:21px;text-align:center;padding:9px 0;border-radius:4px;line-height:1.3}
.prob .v{color:var(--org);font-size:17px;line-height:1.7}
table.tb{width:100%;border-collapse:collapse;font-size:16px}
table.tb th{background:var(--navy);color:#fff;font-weight:700;padding:8px 10px;border:1px solid #fff;text-align:center}
table.tb td{padding:8px 10px;border:1px solid #c9d6ea;line-height:1.5;vertical-align:middle;color:var(--ink2)}
table.tb tr:nth-child(even) td{background:#f3f7fd}
table.tb td.k{font-weight:800;color:var(--navy);text-align:center;background:var(--lb)!important}
table.tb tr.hl td{background:#fdf1e8!important}
.st{border:1.5px solid #b8c7e3;border-radius:6px;background:#fff;display:flex;flex-direction:column;overflow:hidden}
.st>.sh{background:var(--navy);color:#fff;font-weight:800;font-size:16px;padding:6px 10px;display:flex;justify-content:space-between;align-items:center}
.st>.sh i{font-style:normal;font-weight:400;font-size:13px;opacity:.9}
.st>.sh .no{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#fff;color:var(--navy);font-size:13px;margin-right:7px}
.st.b>.sh{background:var(--blue)}
.sb{padding:10px;display:flex;flex-direction:column;gap:9px;flex:1}
.blk{border:1px solid #bcd3f5;background:#e8f1fd;border-radius:5px;padding:5px 9px}
.blk b{display:block;font-size:16px;color:#111}
.blk span{display:block;font-size:14.5px;color:var(--ink2);line-height:1.55;margin-top:2px}
.blk.w{background:#fff;border-color:#c9d6ea}
.blk.o{background:#fdf1e8;border-color:#f0c9a8}
.blk.o b{color:var(--org)}
.tag{display:inline-block;background:var(--orgl);color:var(--org);font-weight:800;border-radius:5px;padding:3px 12px;font-size:16px}
.c2{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--navy)}
.c1{display:inline-block;width:14px;height:14px;border-radius:50%;background:linear-gradient(90deg,var(--navy) 50%,#fff 50%);border:1.5px solid var(--navy)}
.c0{display:inline-block;width:14px;height:14px;border-radius:50%;border:1.5px solid #b9c1cc}
.cx{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--red)}
table.mx{width:100%;border-collapse:collapse;font-size:15px;text-align:center}
table.mx th{background:var(--navy);color:#fff;padding:6px 4px;border:1px solid #fff;font-size:14.5px;line-height:1.3}
table.mx th.m{background:var(--blue)}
table.mx td{padding:8px 4px;border:1px solid #d3dcea}
table.mx td.l{text-align:left;font-weight:700;color:#111;padding-left:8px}
table.mx td.l small{display:block;font-weight:400;color:var(--ink3);font-size:12.5px}
table.mx tr.me td{background:#fdf1e8}
.tlx{position:relative;margin-top:16px}
.tlx .ln{position:absolute;left:0;right:0;top:44px;height:4px;background:var(--navy)}
.tlx .nodes{display:grid;gap:12px;position:relative}
.tlx .nd{text-align:center}
.tlx .dt{font-weight:800;color:var(--navy);font-size:17px;height:30px}
.tlx .dot{width:18px;height:18px;border-radius:50%;background:#fff;border:4px solid var(--navy);margin:4px auto 10px}
.tlx .cd{border:1.5px solid #b8c7e3;border-radius:6px;background:#fff;padding:12px;text-align:left;min-height:300px}
.tlx .cd b{display:block;color:var(--navy);font-size:19px;margin-bottom:8px}
.tlx .cd p{font-size:16.5px;line-height:1.75;color:var(--ink2)}
.cv{position:absolute;inset:0;background:linear-gradient(135deg,#0f2a6b 0%,#1f3a8a 45%,#2c5fc4 100%)}
.cv .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px}
.cv .card{position:absolute;left:90px;right:90px;top:150px;background:rgba(255,255,255,.96);border-radius:6px;padding:44px 50px;box-shadow:0 10px 30px rgba(0,0,0,.3)}
.cv .card .t1{font-size:40px;font-weight:900;color:var(--navy);line-height:1.4}
.cv .card .t2{font-size:30px;font-weight:800;color:var(--red);margin-top:12px}
.cv .card .ln{height:5px;width:220px;background:var(--red);margin:20px 0}
.cv .card .m{font-size:20px;color:#333;line-height:1.8}
.toc{position:absolute;inset:0}
.toc .l{position:absolute;left:0;top:0;bottom:0;width:300px;background:linear-gradient(180deg,#1f3a8a,#2c5fc4);color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center}
.toc .l b{font-size:54px;letter-spacing:8px;writing-mode:vertical-rl;font-weight:900}
.toc .l small{font-size:18px;letter-spacing:6px;opacity:.6;margin-top:14px}
.toc .r{position:absolute;left:380px;right:90px;top:130px;display:flex;flex-direction:column;gap:30px}
.toc .it{display:flex;align-items:center;gap:22px;background:var(--navy);color:#fff;padding:18px 26px;border-radius:4px;box-shadow:0 3px 8px rgba(0,0,0,.2)}
.toc .it span{font-size:40px;font-weight:900;font-family:"Times New Roman"}
.toc .it div{font-size:30px;font-weight:800}
.toc .it small{display:block;font-size:16px;font-weight:400;opacity:.85;margin-top:4px}
.tx{font-size:14.5px;line-height:1.65;color:#333}
.ex{background:#f6f8fc;border-left:3px solid var(--blue);padding:6px 9px;font-size:13.5px;line-height:1.6;color:#333}
.ex b{display:block;color:var(--blue);font-size:13.5px}
.gl{display:grid;grid-template-columns:52px 1fr 92px;align-items:center;gap:12px;border:1.5px solid #b8c7e3;border-radius:6px;padding:10px 12px;background:#fff;flex:1}
.gl .gn{width:44px;height:44px;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font-size:22px;font-weight:900}
.gl.b .gn{background:var(--blue)}
.gl b{font-size:17.5px;color:#111}.gl p{font-size:14.5px;line-height:1.55;color:#444;margin-top:3px}
.gl i{font-style:normal;background:var(--orgl);color:var(--org);font-weight:800;font-size:14px;border-radius:4px;padding:4px 6px;text-align:center}
.qb{border:1.5px solid #e0b28f;background:#fdf6f1;border-radius:6px;padding:8px 12px;font-size:15.5px;line-height:1.5;color:#222}
.qb b{color:var(--org);margin-right:8px}.qb i{display:block;font-style:normal;font-size:13px;color:#888;margin-top:2px}
.ob{border:2px solid var(--navy);background:var(--lb);border-radius:6px;padding:8px 12px;text-align:center;font-size:15.5px;font-weight:800;color:var(--navy)}
.ob.b{border-color:var(--blue);background:#fff;color:var(--blue)}
.dm{border:1.5px solid #bcd3f5;background:#e8f1fd;border-radius:6px;padding:6px 8px;text-align:center;font-size:13.5px;color:#444}
.dm b{display:block;color:var(--navy);font-size:15.5px}
.ly{display:grid;grid-template-columns:118px 1fr;gap:8px}
.lh{background:var(--navy);color:#fff;font-weight:800;border-radius:5px;display:grid;place-items:center;text-align:center;font-size:16px;line-height:1.4}
.lh.b{background:var(--blue)}
.lg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.lg .blk{padding:9px 10px}
.flw{display:flex;align-items:center;gap:6px;margin-top:10px}
.flw span{flex:1;background:var(--lb);border:1px solid #bcd3f5;border-radius:5px;padding:7px 4px;text-align:center;font-size:14.5px;font-weight:800;color:var(--navy)}
.flw span.o{background:var(--orgl);border-color:#f0c9a8;color:var(--org)}
.flw i{font-style:normal;color:var(--navy);font-weight:900}
.sp{display:flex;align-items:center;gap:0}
.sp span{flex:1;text-align:center;font-size:13px;padding-top:24px;position:relative;color:#333}
.sp span::before{content:"";position:absolute;top:2px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;border:3px solid #b9c1cc;background:#fff;z-index:1}
.sp span::after{content:"";position:absolute;top:10px;left:-50%;width:100%;height:3px;background:#d0d6df}
.sp span:first-child::after{display:none}
.sp span.d1::before{background:var(--navy);border-color:var(--navy)}
.sp span.d1::after{background:var(--navy)}
.sp span.d2::before{background:linear-gradient(90deg,var(--org) 50%,#fff 50%);border-color:var(--org)}
.sp span.d2::after{background:var(--navy)}
.sp span.d1,.sp span.d2{font-weight:800;color:#111}
i.lg1,i.lg2,i.lg0{display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px}
i.lg1{background:var(--navy)}i.lg2{background:linear-gradient(90deg,var(--org) 50%,#fff 50%);border:2px solid var(--org)}i.lg0{border:2px solid #b9c1cc}
.pg3{display:grid;grid-template-columns:380px 1fr 300px;gap:12px;margin-top:10px;height:430px}
.pc{border:1.5px solid #b8c7e3;border-radius:6px;padding:10px 12px;background:#fff;display:flex;flex-direction:column}
.pc.mid{align-items:center;justify-content:center;background:#fbfcfe}
.tk{display:grid;grid-template-columns:30px 1fr;gap:10px;margin-top:9px;align-items:start}
.tk>span{width:28px;height:28px;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font-weight:900;font-size:15px}
.tk b{font-size:16px;color:#111}.tk p{font-size:14px;line-height:1.55;color:#444;margin-top:2px}
.gq{display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:center;width:100%;border:1.5px solid #bcd3f5;background:#f3f7fd;border-radius:6px;padding:8px 12px;margin-top:8px}
.gq .gv{font-size:30px;font-weight:900;color:var(--navy);text-align:center;font-family:"Times New Roman"}
.gq b{display:block;font-size:16px;color:#111}.gq span{font-size:13.5px;color:#555}
.gq.o{background:#fdf1e8;border-color:#f0c9a8}.gq.o .gv{color:var(--org)}
.gantt{margin-top:12px;border:1.5px solid #b8c7e3;border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:9px}
.gh,.gr{display:grid;grid-template-columns:210px repeat(12,1fr);gap:4px;align-items:center}
.gh span{text-align:center;font-weight:800;color:var(--navy);font-size:14px;border-bottom:2px solid var(--navy);padding-bottom:4px}
.gk{font-weight:800;color:#111;font-size:15.5px}
.gr{min-height:60px;background:#f8fafd;border-radius:4px}
.gb{background:var(--blue);color:#fff;border-radius:4px;padding:8px 8px;font-size:13.5px;font-weight:700;text-align:center;line-height:1.35}
.gb.n{background:var(--navy)}.gb.o{background:#e07b39}
.gm{background:var(--orgl);color:var(--org);border:1.5px solid #e0b28f;border-radius:16px;padding:6px 6px;font-size:13px;font-weight:800;text-align:center}
.blank-image{display:grid;place-items:center;align-self:center;width:100%;min-height:2em;color:#687389;font-size:15px;font-weight:600;text-align:center}
```

## 组件速查

画布固定 1280×720。每页骨架：`<section class="slide">` → 页头 `.tt`（标题）+ `.tl`（分隔线）→ 主体 `.body` → 页码 `.pn`。

### 页头与页码
- `<div class="tt"><h1>陈述句标题</h1></div><div class="tl"></div>`，标题自动带深蓝竖块，不要自己再加装饰。
- `<div class="pn">05 / 20</div>` 固定在右下角，每页都要有。

### 主体（`.body`）里最常用的四类结构
1. **导语条**：`<div class="lead">结论句，<em>关键词变红</em></div>`；`lead.o` 为橙色变体，用于「问题 / 风险」。
2. **内容区**：紧跟导语条的表格、结构块、流程图，用 `display:grid` 自行分栏（写在 style 属性里即可）。
3. **底部结论**：`<div class="concl">…<b>关键判断</b>…</div>`（红色条）；`concl.box` 为白底描边版本。
4. **小标题**：`<div class="h">栏目名</div>`（自动带红色方框），下面接 `ul.d` 列表。

### 按信息形态选组件
- 参数/方案对比 → `<table class="tb">`：`th` 表头，`td.k` 行首标签，`tr.hl` 高亮对比行。
- 多维能力矩阵 → `<table class="mx">`：`th.m` 强调列，`td.l` 行名（可带 `<small>` 副标题），`tr.me` 高亮本方案，单元格内用 `<i class="c2"></i>`（实心）/`<i class="c1"></i>`（半）/`<i class="c0"></i>`（空心）表示达成度。
- 问题 → 对策 → `<div class="prob"><div class="k">难点</div><div class="v">说明</div></div>`，可多行叠放。
- 流程/技术路线 → `<div class="flw"><span>环节</span><i>▸</i><span>环节</span>…</div>`，末环节加 `span.o`。
- 阶段进度 → `<div class="sp"><span class="d1">已完成</span><span class="d2">进行中</span><span>未开始</span></div>`。
- 时间轴 → `<div class="tlx"><div class="ln"></div><div class="nodes" style="grid-template-columns:repeat(5,1fr)"><div class="nd"><div class="dt">2024 Q1</div><div class="dot"></div><div class="cd"><b>阶段名</b><p>说明</p></div></div>…</div></div>`。
- 项目排期 → `<div class="gantt">`（`.gh` 月份表头 + `.gr` 行，`.gb` 用 `style="grid-column:2 / 8"` 控制跨月，`.gm` 为里程碑）。
- 分层/体系 → `<div class="ly"><div class="lh">层名</div><div class="lg">` 内四个 `.blk`（`b` 标题 + `span` 说明）`</div></div>`，可叠多层。
- 卡片列 → `.blk`（浅蓝）、`.blk.w`（白底）、`.blk.o`（橙色警示），内含 `b` + `span`。
- 带标题的面板 → `<div class="st"><div class="sh"><span class="no">1</span>面板标题</div><div class="sb">内容</div></div>`。
- 三栏分析 → `<div class="pg3">`，左 `.pc`、中 `.pc.mid`（图）、右 `.pc`，栏内用 `.tk`（编号 + 标题 + 说明）。
- 指标 → `<div class="gq"><div class="gv">28.6%</div><div><b>指标名</b><span>说明</span></div></div>`，可 `gq.o` 强调。
- 示意图 → `<div class="fbox"><svg viewBox="0 0 360 240">…</svg></div>` + `<div class="cap">图注</div>`。
- 封面 → `.cv` > `.grid` + `.card`（`.t1` 主标题、`.t2` 副标题、`.ln` 红线、`.m` 汇报人/单位）。
- 目录 → `.toc` > `.l`（侧栏章节号）+ `.r`（`.it` 条目，含 `<span>01</span><div>标题<small>说明</small></div>`）。

### 用户配图（data-slot 占位）
用户在大纲页给某页挂了图时，prompt 会写明每张图的位置。**占位结构固定，真实图片由程序填进去**，不要自己写 `<img src>`：

```html
<figure data-slot="img1"><img alt="一句话描述" /><figcaption>图注</figcaption></figure>
```

位置怎么排：

- **左侧 / 右侧**：主体用 `display:grid;grid-template-columns:1fr 460px`（右侧）或 `460px 1fr`（左侧），图放对应栏，高度跟文字栏对齐。
- **上方**：主体用纵向 flex，图在上（`flex:0 0 300px`），文字在下。
- **下方**：文字在上，图在下（`flex:0 0 300px`）。
- **大图**：图占主体左侧约 2/3 尽量放大，右侧留 260–300px 窄栏写 2–3 条说明；不要整页只剩图。

## 范例页

```html
<section class="slide">
  <div class="cv"><div class="grid"></div>
    <div class="card">
      <div class="t1">高效钙钛矿/晶硅叠层电池<br>界面钝化与稳定性研究</div>
      <div class="t2">国家重点研发计划 · 中期进展汇报</div>
      <div class="ln"></div>
      <div class="m">汇报人：张科研<br>2026 年 11 月</div>
    </div></div>
</section>
```

```html
<section class="slide">
  <div class="tt"><h1>三条技术路线的关键参数对比</h1></div><div class="tl"></div>
  <div class="body">
    <div style="display:grid;grid-template-columns:560px 1fr;gap:22px">
      <table class="tb" style="font-size:17px">
        <tr><td class="k" style="width:130px">技术路线</td><td>PERC</td><td>TOPCon</td><td>HJT</td></tr>
        <tr><td class="k">量产效率</td><td>23.5%</td><td>25.8%</td><td>25.2%</td></tr>
        <tr><td class="k">设备投资</td><td>低</td><td>中</td><td>高</td></tr>
        <tr class="hl"><td class="k">钝化方式</td><td>Al₂O₃ 背钝化</td><td>隧穿氧化层</td><td>本征非晶硅</td></tr>
        <tr><td class="k">温度系数</td><td>−0.35%/℃</td><td>−0.30%/℃</td><td>−0.24%/℃</td></tr>
        <tr><td class="k">产业化成熟度</td><td>成熟</td><td>快速放量</td><td>爬坡中</td></tr>
      </table>
      <div>
        <div class="lead" style="font-size:18px">TOPCon 在<em>效率与成本</em>之间取得平衡，是当前扩产主线</div>
        <div class="h">效率瓶颈</div><ul class="d"><li>正面金属栅线遮光损失约 2.1%</li></ul>
        <div class="h">成本结构</div><ul class="d"><li>银浆占非硅成本 38%，降银是首要方向</li></ul>
        <div class="h">稳定性</div><ul class="d"><li>PID 衰减需控制在 2% 以内</li></ul>
      </div>
    </div>
    <div class="concl">三种路线<b>效率差距收窄至 0.6 个百分点</b>，成本与稳定性成为下一阶段分水岭</div>
  </div>
  <div class="pn">05 / 20</div></section>
```

```html
<section class="slide">
  <div class="tt"><h1>技术路线：四层结构逐级突破</h1></div><div class="tl"></div>
  <div class="body">
    <div class="lead">从<em>材料</em>到<em>器件</em>再到<em>组件</em>，按层级拆解攻关目标</div>
    <div style="display:grid;grid-template-columns:1fr 300px;gap:14px;margin-top:10px">
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="ly"><div class="lh">材料层<br>钙钛矿</div><div class="lg"><div class="blk"><b>组分调控</b><span>Cs/FA 比例优化</span></div><div class="blk"><b>添加剂</b><span>抑制离子迁移</span></div><div class="blk"><b>结晶控制</b><span>反溶剂法</span></div><div class="blk"><b>带隙匹配</b><span>1.68 eV</span></div></div></div>
        <div class="ly"><div class="lh">界面层<br>钝化</div><div class="lg"><div class="blk"><b>SAM 自组装</b><span>降低界面复合</span></div><div class="blk"><b>氧化镍空穴层</b><span>能级对齐</span></div><div class="blk"><b>缓冲层</b><span>阻挡离子扩散</span></div><div class="blk"><b>钝化剂</b><span>PEAI 后处理</span></div></div></div>
        <div class="ly"><div class="lh b">器件层<br>叠层</div><div class="lg"><div class="blk w"><b>绒面织构</b><span>陷光结构</span></div><div class="blk w"><b>中间复合层</b><span>隧穿结</span></div><div class="blk w"><b>电极</b><span>透明导电膜</span></div><div class="blk w"><b>封装</b><span>阻水阻氧</span></div></div></div>
        <div class="ly"><div class="lh b">组件层<br>应用</div><div class="lg"><div class="blk w"><b>互连</b><span>低温焊带</span></div><div class="blk w"><b>层压</b><span>POE 胶膜</span></div><div class="blk w"><b>可靠性</b><span>双 85 老化</span></div><div class="blk w"><b>示范</b><span>屋顶实证电站</span></div></div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="st"><div class="sh" style="background:var(--org)"><span>关键卡点</span></div><div class="sb" style="gap:6px"><div class="blk o"><b>湿热稳定性</b><span>85℃/85%RH 1000h</span></div><div class="blk o"><b>大面积均匀性</b><span>30×30 cm² 效率损失</span></div><div class="blk o"><b>铅泄漏</b><span>需满足 RoHS 限值</span></div></div></div>
        <div class="st" style="flex:1"><div class="sh"><span>阶段判断</span></div><div class="sb"><div class="tx" style="font-size:13.5px;line-height:1.7">材料与界面层已在小面积器件验证，器件层进入中试，组件层处于可靠性摸底阶段。</div></div></div>
      </div>
    </div>
    <div class="flw"><span>材料合成</span><i>▸</i><span>界面钝化</span><i>▸</i><span>器件制备</span><i>▸</i><span>组件封装</span><i>▸</i><span class="o">示范验证</span></div>
    <div class="concl">四层结构环环相扣，<b>界面钝化</b>是当前效率提升的主要瓶颈</div>
  </div>
  <div class="pn">08 / 20</div></section>
```

```html
<section class="slide">
  <div class="tt"><h1>研究进度：五个阶段按期推进</h1></div><div class="tl"></div>
  <div class="body">
    <div class="lead">前两阶段已完成，<em>第三阶段</em>正在进行</div>
    <div class="tlx"><div class="ln"></div>
      <div class="nodes" style="grid-template-columns:repeat(5,1fr)">
        <div class="nd"><div class="dt">2025 Q1</div><div class="dot"></div><div class="cd"><b>方案设计</b><p>完成文献调研与路线论证，确定四条技术路线。</p></div></div>
        <div class="nd"><div class="dt">2025 Q3</div><div class="dot"></div><div class="cd"><b>材料合成</b><p>建立反溶剂结晶工艺，小面积效率达 26.1%。</p></div></div>
        <div class="nd"><div class="dt">2026 Q2</div><div class="dot"></div><div class="cd"><b>界面优化</b><p>SAM 钝化使开路电压提升 42 mV。</p></div></div>
        <div class="nd"><div class="dt">2026 Q4</div><div class="dot"></div><div class="cd"><b>器件中试</b><p>30×30 cm² 组件效率验证与工艺放大。</p></div></div>
        <div class="nd"><div class="dt">2027 Q2</div><div class="dot"></div><div class="cd"><b>示范应用</b><p>屋顶实证电站并网运行一年。</p></div></div>
      </div></div>
    <div class="concl box">当前进度<b>符合计划</b>，界面优化阶段提前一个季度完成</div>
  </div>
  <div class="pn">12 / 20</div></section>
```

```html
<section class="slide">
  <div class="tt"><h1>项目排期与里程碑</h1></div><div class="tl"></div>
  <div class="body">
    <div class="lead">整体周期 24 个月，<em>2026 年底</em>完成中试线贯通</div>
    <div class="gantt">
      <div class="gh"><div></div><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>10</span><span>11</span><span>12</span></div>
      <div class="gr"><div class="gk">材料与配方开发</div><div class="gb" style="grid-column:2 / 6">组分筛选</div><div class="gb" style="grid-column:6 / 9">稳定性提升</div></div>
      <div class="gr"><div class="gk">界面钝化工艺</div><div class="gb" style="grid-column:4 / 8">SAM 与缓冲层</div></div>
      <div class="gr"><div class="gk">器件与中试</div><div class="gb n" style="grid-column:8 / 11">中试线贯通</div><div class="gb n" style="grid-column:11 / 14">良率爬坡</div></div>
      <div class="gr"><div class="gk">组件可靠性</div><div class="gb o" style="grid-column:9 / 14">双 85 老化与认证</div></div>
      <div class="gr"><div class="gk">里程碑</div><div class="gm" style="grid-column:2 / 5">方案冻结</div><div class="gm" style="grid-column:7 / 10">效率达标</div><div class="gm" style="grid-column:12 / 14">并网示范</div></div>
    </div>
    <div class="concl">排期<b>无关键路径冲突</b>，可靠性测试与中试并行可压缩 2 个月工期</div>
  </div>
  <div class="pn">15 / 20</div></section>
```

```html
<section class="slide">
  <div class="tt"><h1>配体空间位阻主导反应速率的差异</h1></div><div class="tl"></div>
  <div class="body">
    <div class="lead">相同条件下三种配体的初始速率相差<em>4 倍</em>，位阻是首要变量</div>
    <div style="display:grid;grid-template-columns:1fr 460px;gap:22px;margin-top:14px;height:calc(100% - 134px)">
      <div>
        <div class="h">实验条件</div><ul class="d"><li>Pd(OAc)₂ 5 mol%，K₂CO₃ 2 eq，DMF 80 ℃</li></ul>
        <div class="h">观测结果</div><ul class="d"><li>L1 92%／2 h；L2 78%／5 h；L3 41%／12 h</li></ul>
        <div class="h">初步判断</div><ul class="d"><li>位阻增大后还原消除受阻，速率随之下降</li></ul>
      </div>
      <figure data-slot="img1"><img alt="三种配体的结构与对应初始速率" /><figcaption>三种配体的结构与其初始速率（用户提供）</figcaption></figure>
    </div>
    <div class="concl">位阻差异可解释主要趋势，仍需<b>对照实验</b>分离电子效应</div>
  </div>
  <div class="pn">09 / 20</div></section>
```
