<div align="center">

# 🧭 PromptAtlas

### 把优秀的科研绘图 Prompt，沉淀成可复用的视觉知识库。

**采集 · 分析 · 优化 · 生成 · 复用**

[![在线体验](https://img.shields.io/badge/在线体验-打开_PromptAtlas-0D8B76?style=for-the-badge&logo=googlechrome&logoColor=white)](https://promptatlas-lab.vinciby.chatgpt.site/)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-6E5CC2?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](package.json)

[English](README.md) · **简体中文**

</div>

---

<div align="center">
  <a href="https://promptatlas-lab.vinciby.chatgpt.site/">
    <img src="docs/assets/promptatlas-overview.png" alt="PromptAtlas 科研绘图提示词图谱、灵感画廊与创作工作区" width="100%" />
  </a>
  <br />
  <sub>PromptAtlas 灵感探索首页——点击图片即可打开在线应用。</sub>
</div>

<br />

## 为什么需要 PromptAtlas？

在科研绘图中，一条优秀的 Prompt 不只是对画面的描述，更是对科学事实、逻辑拓扑、信息层级、视觉语言和生成约束的高度浓缩。

PromptAtlas 将 **Prompt 与生成图片成对保存**，让有价值的生图经验不再散落于聊天记录。同时，它允许收藏没有 Prompt 的论文参考图，自动提取可复用的配色与框架结构，并串联起从灵感采集到实际生成的完整流程。

> 面向研究人员、研究生、科研内容创作者，以及需要反复制作论文主图、实验结果图、基金答辩图和知识故事图的用户。

## ✨ 核心能力

| 功能 | 说明 |
| --- | --- |
| 🧬 **Prompt—图片内容库** | 将图片、原始 Prompt、模型、分类、配色和框架作为一条完整记录保存。 |
| 📚 **论文参考图收藏** | 即使没有 Prompt，也能保存论文中的优秀配图，并可补充论文标题、DOI 或来源链接。 |
| 🎨 **视觉要素自动分析** | 在浏览器中直接提取主色，并判断图片的整体框架结构，结果支持手动修正。 |
| 🧠 **科研 Prompt 优化器** | 在保护科学事实、因果关系和锁定术语的前提下，将模糊想法扩写成专业生图指令。 |
| 🌐 **中英文控制** | 同时控制优化后 Prompt 的语言，以及生成图片内标题、标签和注释的语言。 |
| 🔌 **自带模型服务** | 用户可以配置 Base URL、API Key、文本模型和生图模型，支持 OpenAI 兼容接口及可信中转服务。 |
| 🧪 **生图实验室** | 生成多个候选方案；收藏时同步保存图片、Prompt、模型、画面比例和质量参数。 |
| 🤝 **私有与公开资源** | 内容可以仅自己可见，也可以公开给其他已登录用户浏览、复用和个人收藏。 |

## 四类科研绘图场景

PromptAtlas 围绕四类高频研究工作组织视觉资源：

1. **科研论文绘图** —— 机制图、框架图、算法图、流程图和概念示意图。
2. **实验结果绘图** —— 对比、趋势、热力图、消融实验和结果总结。
3. **项目答辩 / 基金申请** —— 核心贡献、技术路线、研究阶段和项目叙事。
4. **知识学习故事图** —— 知识讲解、学习路径与科学传播。

这套分类可以继续扩展，新增绘图类型不会破坏项目核心的 Prompt—图片存储方式。

## 使用流程

```mermaid
flowchart LR
    A[收藏一张图片] --> B{是否有 Prompt?}
    B -->|有| C[保存 Prompt—图片对]
    B -->|没有| D[保存论文参考图]
    C --> E[提取配色与框架]
    D --> E
    E --> F[浏览、搜索与共享]
    F --> G[优化 Prompt]
    G --> H[生成候选图片]
    H --> I[收藏图片 + Prompt + 模型 + 参数]
    I --> F
```

## Prompt 优化器

优化器通过三个明确选项理解用户意图，而不是依靠猜测：

- **优化方式：** 科研严谨、期刊美学、答辩展示或创意扩展。
- **目标生图模型：** GPT Image、Gemini Image 或其他 OpenAI 兼容模型。
- **成图文字语言：** English 或中文。

锁定术语会保持原始拼写、大小写与符号。优化器同时被要求保护科学事实、因果关系和核心拓扑，并且只返回一条可以直接使用的完整 Prompt。

## 使用自己的模型

PromptAtlas 支持配置 OpenAI 兼容服务，包括官方 API 和用户信任的中转服务。

```text
Base URL   → https://your-provider.example/v1
API Key    → 只保存在当前浏览器
优化模型    → GPT / Gemini / Claude 兼容文本模型
生图模型    → GPT Image / Gemini Image / 兼容生图模型
```

API Key 保存在浏览器本地存储中，模型请求时经应用后端临时转发，不会写入 PromptAtlas 云端数据库。

## 技术栈

- **前端：** React 19、TypeScript、HTML/CSS、Vinext、Vite
- **运行环境：** Cloudflare Workers 兼容的边缘运行时
- **数据库：** Cloudflare D1、Drizzle ORM 与自动生成的迁移文件
- **图片存储：** Cloudflare R2
- **身份认证：** 由托管环境提供的账号身份登录
- **模型调用：** 用户可配置的 OpenAI 兼容 API 代理

## 快速开始

### 环境要求

- Node.js `22.13+`
- pnpm

### 本地运行

```bash
git clone https://github.com/invinciby/PromptAtlas.git
cd PromptAtlas
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。

### 生产构建

```bash
pnpm build
```

数据库结构变更使用 Drizzle 生成迁移：

```bash
pnpm db:generate
```

## 项目结构

```text
PromptAtlas/
├── app/                    # 应用外壳、身份认证和 API 路由
│   └── api/                # 内容、图片、收藏、生成结果和模型代理
├── db/                     # D1 访问层与 Drizzle 数据结构
├── drizzle/                # 自动生成的 SQL 迁移
├── public/prototype/       # 浏览器中的交互式工作区
├── index.html              # 产品主界面源文件
├── app.js                  # 导航、优化器和生图流程
├── upload.js               # 上传、图片分析、内容库与共享流程
└── styles.css              # 主要视觉样式
```

## 数据与隐私

- 私有内容只有上传者本人可以查看。
- 公开内容可以被已登录用户浏览和收藏。
- 生图结果收藏保留在当前用户自己的工作台。
- 模型 API Key 仅保存在当前浏览器，不会持久化到 D1。
- 图片文件与结构化元数据分别存储。

## 参与贡献

欢迎提交 Issue 和 Pull Request。提出新功能时，建议说明它服务于哪一种科研绘图流程，并始终将 Prompt 与图片之间的对应关系作为设计核心。

## 开源许可

PromptAtlas 使用 [GNU Affero General Public License v3.0](LICENSE) 开源。

<div align="center">

**为每一条值得保留的 Prompt，建立视觉记忆。**

[打开在线网站](https://promptatlas-lab.vinciby.chatgpt.site/) · [阅读英文版](README.md)

</div>
