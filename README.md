<div align="center">

# 🧭 PromptAtlas

### Turn great scientific figure prompts into a reusable visual knowledge base.

**Collect · Analyze · Refine · Generate · Reuse**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_PromptAtlas-0D8B76?style=for-the-badge&logo=googlechrome&logoColor=white)](https://promptatlas-lab.vinciby.chatgpt.site/)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-6E5CC2?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](package.json)

**English** · [简体中文](README.zh-CN.md)

</div>

---

<div align="center">
  <a href="https://promptatlas-lab.vinciby.chatgpt.site/">
    <img src="docs/assets/promptatlas-overview.png" alt="PromptAtlas visual knowledge lab — inspiration gallery and scientific prompt workspace" width="100%" />
  </a>
  <br />
  <sub>The PromptAtlas inspiration gallery — click the image to open the live application.</sub>
</div>

<br />

## Why PromptAtlas?

In scientific illustration, a strong prompt is more than a description—it is a compact specification of scientific facts, topology, information hierarchy, visual language, and rendering constraints.

PromptAtlas keeps the **prompt and its resulting image together**, so valuable generation experience does not disappear into chat history. It also supports paper figures without prompts, extracts reusable color palettes and layout structures, and provides a complete workflow from inspiration to generation.

> Built for researchers, graduate students, scientific communicators, and anyone who repeatedly creates publication figures, experimental visualizations, proposal slides, or educational story graphics.

## ✨ Highlights

| Capability | What it does |
| --- | --- |
| 🧬 **Prompt–image library** | Stores the image, original prompt, model, category, color palette, and layout structure as one reusable record. |
| 📚 **Paper figure collection** | Saves inspiring figures from papers even when no prompt is available, with optional paper title, DOI, or source URL. |
| 🎨 **Automatic visual analysis** | Extracts the dominant color palette and infers the overall figure structure directly in the browser. |
| 🧠 **Scientific prompt optimizer** | Rewrites rough ideas into rigorous image prompts while protecting scientific facts, causal logic, and locked terminology. |
| 🌐 **Chinese / English control** | Controls both the optimized prompt language and the language used for labels inside the generated figure. |
| 🔌 **Bring your own model** | Connects to OpenAI-compatible endpoints through a configurable Base URL, API key, text model, and image model. |
| 🧪 **Image generation lab** | Generates multiple candidates and preserves the prompt, model, aspect ratio, and quality settings with each favorite. |
| 🤝 **Private or shared resources** | Keeps records private or publishes them to other authenticated users for reuse and personal collection. |

## Four scientific creation tracks

PromptAtlas organizes visual knowledge around four recurring research workflows:

1. **Scientific paper figures** — mechanisms, frameworks, algorithms, workflows, and conceptual diagrams.
2. **Experimental result figures** — comparisons, trends, heatmaps, ablations, and result summaries.
3. **Defense & grant figures** — contribution overviews, technical roadmaps, milestones, and proposal narratives.
4. **Knowledge story graphics** — visual explanations, learning journeys, and science communication.

The taxonomy is intentionally extensible, so additional figure types can be added without changing the core prompt–image model.

## How it works

```mermaid
flowchart LR
    A[Collect an image] --> B{Prompt available?}
    B -->|Yes| C[Save prompt–image pair]
    B -->|No| D[Save paper reference figure]
    C --> E[Extract palette & layout]
    D --> E
    E --> F[Browse, search & share]
    F --> G[Optimize prompt]
    G --> H[Generate candidates]
    H --> I[Favorite image + prompt + model + parameters]
    I --> F
```

## Prompt optimization

The optimizer combines three explicit controls instead of guessing user intent:

- **Optimization mode:** Scientific Rigor, Journal Aesthetics, Defense Presentation, or Creative Expansion.
- **Target image model:** GPT Image, Gemini Image, or another OpenAI-compatible model.
- **Figure text language:** English or Chinese.

Locked terms retain their exact spelling, capitalization, and symbols. The optimizer is instructed to preserve scientific facts, causal relationships, and topology, and to return only one production-ready prompt.

## Your models, your keys

PromptAtlas supports configurable OpenAI-compatible services, including official APIs and trusted relay providers.

```text
Base URL  →  https://your-provider.example/v1
API Key   →  stored only in the current browser
Text model → GPT / Gemini / Claude-compatible model
Image model → GPT Image / Gemini Image / compatible image model
```

The API key is stored in browser local storage and is forwarded temporarily through the application proxy for model requests. It is not written to the PromptAtlas cloud database.

## Tech stack

- **Frontend:** React 19, TypeScript, HTML/CSS, Vinext and Vite
- **Runtime:** Cloudflare Workers-compatible edge runtime
- **Database:** Cloudflare D1 with Drizzle ORM and generated migrations
- **Image storage:** Cloudflare R2
- **Authentication:** account-aware sign-in provided by the hosting environment
- **Model access:** configurable OpenAI-compatible API proxy

## Quick start

### Requirements

- Node.js `22.13+`
- pnpm

### Run locally

```bash
git clone https://github.com/invinciby/PromptAtlas.git
cd PromptAtlas
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
pnpm build
```

Database schema changes are managed through generated Drizzle migrations:

```bash
pnpm db:generate
```

## Project structure

```text
PromptAtlas/
├── app/                    # Application shell, authentication, and API routes
│   └── api/                # Prompt pairs, images, favorites, generations, model proxy
├── db/                     # D1 access and Drizzle schema
├── drizzle/                # Generated SQL migrations
├── public/prototype/       # Browser-facing interactive workspace
├── index.html              # Main product interface source
├── app.js                  # Core navigation, optimizer, and generation workflows
├── upload.js               # Upload, image analysis, library, and sharing workflows
└── styles.css              # Main visual system
```

## Data & privacy

- Private content is visible only to its owner.
- Public content can be viewed and collected by authenticated users.
- Generated-image favorites remain in the owner's workspace.
- Model API keys stay in the current browser and are not persisted in D1.
- Uploaded and generated images are stored separately from structured metadata.

## Contributing

Issues and pull requests are welcome. When proposing a feature, describe the scientific-figure workflow it improves and keep the prompt–image relationship at the center of the design.

## License

PromptAtlas is licensed under the [GNU Affero General Public License v3.0](LICENSE).

<div align="center">

**Build a visual memory for every prompt worth keeping.**

[Open the live app](https://promptatlas-lab.vinciby.chatgpt.site/) · [Read in Chinese](README.zh-CN.md)

</div>
