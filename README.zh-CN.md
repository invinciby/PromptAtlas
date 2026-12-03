<div align="center">

<img src="docs/assets/promptatlas-shrimp-logo.png" alt="PromptAtlas 虾形 Logo" width="148" />

# PromptAtlas

### 面向科研视觉创作的智能工作空间

把散落的 Prompt、论文参考图与模型实验，沉淀为下一张科研图可以直接复用的视觉知识系统。

**采集视觉知识 · 架构专业 Prompt · 连接任意模型**

[![打开 PromptAtlas](https://img.shields.io/badge/打开_PROMPTATLAS-0D8B76?style=for-the-badge&logo=googlechrome&logoColor=white)](https://promptatlas-lab.vinciby.chatgpt.site/)
[![GitHub](https://img.shields.io/badge/GITHUB-PromptAtlas-10282D?style=for-the-badge&logo=github&logoColor=white)](https://github.com/invinciby/PromptAtlas)

[![License](https://img.shields.io/badge/License-AGPL--3.0-6E5CC2)](LICENSE)
[![Runtime](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)](package.json)
[![Storage](https://img.shields.io/badge/Storage-D1_%2B_R2-0D8B76)](db)
[![Models](https://img.shields.io/badge/Models-GPT_%7C_Gemini_%7C_Claude-10282D)](#连接你自己的-ai-能力)

[English](README.md) · **简体中文**

</div>

<br />

<div align="center">
  <a href="https://promptatlas-lab.vinciby.chatgpt.site/">
    <img src="docs/assets/marketing/product-hero.png" alt="PromptAtlas 科研视觉智能产品介绍图" width="100%" />
  </a>
  <br />
  <sub>PromptAtlas——让科研视觉灵感沉淀为可以持续复用的知识。</sub>
</div>

<br />

## 科研图，也需要自己的知识系统

AI 绘图过程中会产生大量真正有价值的经验：最终有效的 Prompt、理解准确的模型、让信息层级清晰的配色，以及能够正确表达科学逻辑的框架结构。但今天，这些知识往往散落在聊天记录、本地文件夹、截图和彼此割裂的工具中。

**PromptAtlas 把每一次有效的视觉实验转化为可复用的科研资产。** 图片、Prompt、模型、生成参数、配色语言与框架结构始终保持关联，让研究者下一次创作可以从已有知识出发，而不是重新从零开始。

<table>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/assets/product/discover.jpg" alt="PromptAtlas 视觉知识库与科研绘图灵感画廊" width="100%" />
      <br/><b>Atlas 灵感库</b><br/><sub>探索科研视觉参考和可以复用的 Prompt—图片知识。</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top"><h3>视觉记忆</h3>将 Prompt—图片对和没有 Prompt 的论文参考图，保存为结构化、可检索的记录。</td>
    <td width="33%" valign="top"><h3>Prompt 智能</h3>把粗略科研构想转化为适配模型的专业 Prompt，同时保护事实、术语和逻辑拓扑。</td>
    <td width="33%" valign="top"><h3>模型编排</h3>连接自己熟悉的模型服务，生成候选图，并把完整创作上下文随收藏一起保存。</td>
  </tr>
</table>

## 一个工作空间，五个相互连接的产品模块

| 产品模块 | 在工作流中的作用 | 始终关联的内容 |
| --- | --- | --- |
| **Atlas 灵感库** | 按科研场景发现自己的或社区公开的视觉参考。 | 图片、Prompt、作者、分类、可见状态 |
| **Visual DNA** | 读取一张图片中值得复用的设计语言。 | 主导配色与框架结构 |
| **Prompt Studio** | 按科研严谨、期刊美学、答辩展示或创意扩展重构构想。 | 原始构想、锁定术语、输出语言、目标模型 |
| **Image Lab** | 通过用户配置的接口执行 Prompt 生图实验。 | Prompt、模型、比例、质量、生成结果 |
| **个人工作台** | 集中管理上传内容、参考图收藏和生成结果收藏。 | 所有权、来源、生成上下文、隐私状态 |

## 真实产品界面

<table>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/assets/product/prompt-optimizer.jpg" alt="PromptAtlas 科研 Prompt 优化器，包含优化意图、目标模型、成图语言与结构化结果" width="100%" />
      <br/><b>Prompt Studio</b><br/><sub>把粗略的科研构想转化为结构严密、适配目标模型的生图 Prompt。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/product/upload-analysis.jpg" alt="PromptAtlas 内容上传与视觉分析工作区" width="100%" />
      <br/><b>Visual Intake</b><br/><sub>采集 Prompt—图片对或无 Prompt 论文参考图，并提取配色与框架。</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/product/image-lab.jpg" alt="PromptAtlas 多模型生图实验室" width="100%" />
      <br/><b>Image Lab</b><br/><sub>使用自己的模型服务生成候选图，并保留完整实验参数。</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/assets/product/workspace.jpg" alt="PromptAtlas 管理上传内容、参考图与生图收藏的个人工作台" width="100%" />
      <br/><b>个人工作台</b><br/><sub>将上传内容、参考图、优化 Prompt 和生成收藏汇聚为属于用户自己的内容库。</sub>
    </td>
  </tr>
</table>

## 闭环科研视觉工作流

<div align="center">
  <img src="docs/assets/marketing/visual-workflow.png" alt="PromptAtlas 从采集视觉灵感、分析、优化 Prompt 到生成图片的完整工作流" width="100%" />
</div>

这个闭环支持两种同样重要的起点：

- **已经拥有 Prompt：** 完整保留 Prompt 与图片的对应关系，使其可以被再次使用。
- **只有优秀的论文配图：** 先作为视觉参考收藏，之后再逐步补充 Prompt 知识。

## 围绕真实科研表达场景设计

<table>
  <tr>
    <td width="25%" valign="top"><b>科研论文绘图</b><br/><sub>机制、算法、架构、流程与概念示意图</sub></td>
    <td width="25%" valign="top"><b>实验结果绘图</b><br/><sub>对比、趋势、热力图、消融实验与结果叙事</sub></td>
    <td width="25%" valign="top"><b>答辩与基金申请</b><br/><sub>核心贡献、技术路线、阶段目标与项目叙事</sub></td>
    <td width="25%" valign="top"><b>知识学习故事图</b><br/><sub>知识讲解、学习路径与科学传播</sub></td>
  </tr>
</table>

分类体系可以持续扩展，新增视觉类型不会改变 Prompt—图片对这一核心数据模型。

## 为科学约束设计的 Prompt 优化器

PromptAtlas 不把优化理解为普通文案润色，而是明确组合四类控制：

- **优化意图** —— 科研严谨、期刊美学、答辩展示或创意扩展。
- **目标生图模型** —— GPT Image、Gemini Image 或其他 OpenAI 兼容生图模型。
- **成图文字语言** —— 有意识地选择生成英文或中文标题、标签与注释。
- **锁定术语** —— 严格保留原始拼写、大小写、符号和专业术语。

优化过程中保护论文的科学事实、因果关系和核心拓扑，只针对布局、视觉语法与不同模型的描述方式进行增强。

## 连接你自己的 AI 能力

<div align="center">
  <img src="docs/assets/marketing/model-ecosystem.png" alt="PromptAtlas 连接 GPT、Gemini、Claude 以及属于用户自己的 Prompt 与图片记忆" width="100%" />
</div>

PromptAtlas 将产品工作流与具体模型服务解耦。用户可以通过自己的配置连接官方 API，或信任的 OpenAI 兼容中转服务。

```text
优化能力层       GPT · Gemini · Claude · 兼容文本模型
生图能力层       GPT Image · Gemini Image · 兼容生图模型
连接配置         Base URL · API Key · 明确的模型名称
密钥存储         仅保存在当前浏览器
```

模型密钥保存在浏览器本地存储中，仅在请求时经应用代理临时转发，不会写入 PromptAtlas 云端数据库。

## 平台架构

```mermaid
flowchart TB
    U[研究者] --> W[PromptAtlas Web 工作空间]
    W --> P[Prompt 智能层]
    W --> V[视觉分析层]
    W --> L[Atlas 内容库与个人工作台]
    P --> G[OpenAI 兼容模型网关]
    G --> M1[GPT]
    G --> M2[Gemini]
    G --> M3[Claude / 中转服务]
    L --> D[(Cloudflare D1<br/>结构化元数据)]
    L --> R[(Cloudflare R2<br/>图片资源)]
    V --> L
```

| 系统层 | 技术方案 |
| --- | --- |
| 产品界面 | React 19、TypeScript、Vinext、Vite |
| 边缘应用 | Cloudflare Workers 兼容运行时 |
| 结构化数据 | Cloudflare D1 + Drizzle ORM |
| 图片资源 | Cloudflare R2 |
| 用户身份 | 托管环境提供的账号身份认证 |
| 模型访问 | 用户可配置的 OpenAI 兼容代理 |

## 隐私是内容模型的一部分

- 每条上传的 Prompt—图片内容都可以设为 **仅自己可见** 或 **公开可见**。
- 私有内容只有上传者本人能够访问。
- 公开内容可以被其他已登录用户浏览和收藏。
- 生图结果收藏保留在所有者的工作台，并携带完整创作上下文。
- API Key 只保存在当前浏览器，不会持久化到 D1。
- 图片对象与结构化元数据分开存储。

## 产品路线图

| 当前能力 | 下一阶段 | 长期愿景 |
| --- | --- | --- |
| Prompt—图片内容库 | 更丰富的框架结构分析 | 协作式科研视觉收藏夹 |
| 无 Prompt 论文参考图 | 可编辑的分析词汇体系 | 可追踪版本的 Prompt 演化 |
| 配色与框架自动提取 | 更清晰的跨模型对比 | 团队级视觉知识记忆 |
| 科研 Prompt 优化 | 更强的搜索与过滤 | 与证据关联的科研绘图 |
| 多模型生图实验室 | 可复用配色与布局模板 | 端到端科研视觉智能助手 |

## 本地启动

```bash
git clone https://github.com/invinciby/PromptAtlas.git
cd PromptAtlas
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。需要 Node.js `22.13+` 与 pnpm。

<details>
<summary><b>生产构建与数据库迁移</b></summary>

```bash
pnpm build
pnpm db:generate
```

</details>

<details>
<summary><b>项目结构</b></summary>

```text
PromptAtlas/
├── app/                    # 应用外壳、身份认证和 API 路由
│   └── api/                # 内容、图片、收藏、生成结果和模型代理
├── db/                     # D1 访问层与 Drizzle 数据结构
├── drizzle/                # 自动生成的 SQL 迁移
├── prototype/              # 静态原型的全部源码
│   ├── index.html          # 产品主界面
│   ├── styles.css          # 产品视觉系统
│   ├── js/                 # 按顺序加载的功能脚本（核心、图片、幻灯片、配色、优化器、素材库等）
│   ├── prompts/            # 运行时提示词：styles/ 风格包与产线各步 *.md skill
│   └── vendor/             # 第三方库（PptxGenJS）
├── public/prototype/       # 浏览器中的交互式工作区（由 scripts/sync-static.mjs 生成）
├── scripts/                # sync-static.mjs 把 prototype/ 发布到 public/，另含提示词与产线校验脚本
└── archive/                # 旧版与临时文件，已加入 .gitignore
```

</details>

## 一起构建 PromptAtlas

PromptAtlas 是一个正在持续开发的开源产品。欢迎提交 Issue 和 Pull Request，尤其期待对科研绘图工作流、视觉分析、模型兼容、隐私控制与 Prompt 知识复用的改进。

项目基于 [GNU Affero General Public License v3.0](LICENSE) 开源。

<br />

<div align="center">

### 每一张优秀的科研图，都会留下可以复用的智能。

**PromptAtlas 让它不再丢失。**

[打开 PromptAtlas](https://promptatlas-lab.vinciby.chatgpt.site/) · [查看 GitHub](https://github.com/invinciby/PromptAtlas) · [English](README.md)

</div>
