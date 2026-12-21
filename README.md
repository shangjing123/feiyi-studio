<p align="center">
  <img src="docs/assets/feiyi-studio-gui.png" alt="Feiyi Studio comparing a bamboo jewelry box and a tote bag, with source notes, audiences, and unit costs" width="920">
</p>

<h1 align="center">Feiyi Studio · 非遗造物局</h1>

<p align="center">
  A local-first design studio for living craft traditions.<br>
  Turn workshop notes into four product ideas, inspect a 3D sample, play a prototype, and prepare a brief for the maker.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0b6ff4?style=flat-square&amp;logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square&amp;logo=node.js&amp;logoColor=white" alt="Node.js 24">
  <img src="https://img.shields.io/badge/local--first-IndexedDB-168f91?style=flat-square" alt="Local-first IndexedDB">
  <img src="https://img.shields.io/badge/Three.js-0.180.0-ad3727?style=flat-square&amp;logo=threedotjs&amp;logoColor=white" alt="Three.js 0.180.0">
  <a href="https://github.com/shangjing123/feiyi-studio/actions/workflows/ci.yml"><img src="https://github.com/shangjing123/feiyi-studio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/feiyi-studio/"><strong>Live interactive demo</strong></a>
  ·
  <a href="#five-minute-installation"><strong>Five-minute installation</strong></a>
  ·
  <a href="https://github.com/shangjing123/feiyi-studio/issues"><strong>Report an issue</strong></a>
</p>

> [!NOTE]
> [Start the bamboo case](https://shangjing123.github.io/feiyi-studio/?demo=bamboo) in Chinese. Select **生成 4 款方案** to compare four ideas based on three fictional workshop articles. Guest work resets on refresh. No account or API key is needed. [中文说明](README.zh-CN.md)

> [!IMPORTANT]
> **Design preview.** Costs, timings, drawings, and sample feedback are for discussion. Confirm the source material, rights, dimensions, and real costs with the people responsible before making or releasing anything.

## What is Feiyi Studio?

When a bamboo panel wears out, can the owner replace it without throwing away the box? The [third workshop note](https://shangjing123.github.io/feiyi-studio/forum/paper3.html) describes a removable retaining ring and two lifting points. Feiyi Studio keeps that note beside the proposed box so a designer can trace the feature back to its source and ask a maker to test the fit.

The studio runs in the browser. Start with the sample library or create a password-protected local workspace for your own research. The public site uses local search and design rules. Cloud storage and model requests require a separate authenticated deployment.

## Five components

| Component | Everyday use | Output |
| --- | --- | ---: |
| [Research library](src/LibraryStudio.jsx) | Select articles, import documents, and check materials, techniques, motifs, and restrictions. | Source excerpts |
| [Proposal engine](src/engine.js) | Compare physical products and digital experiences for a chosen audience and budget. | 4 concepts |
| [3D showroom](src/Showroom.jsx) | Rotate samples, swap motifs, and inspect the construction of a piece. | 12 forms |
| [Interactive prototypes](src/Experience.jsx) | Try the core interaction and review the steps a player takes. | 5 frames |
| [Review and handoff](src/GatePanel.jsx) | Check costs, record evidence, and prepare a maker or developer brief. | Markdown / ZIP |

The [gallery](https://shangjing123.github.io/feiyi-studio/#gallery=8) includes five craft collections. The [WeChat mini program](wechat/) shares the design logic and provides a separate on-device workspace.

## Online demo vs. local installation

| Capability | Online demo | Local installation |
| --- | --- | --- |
| Browse samples, change motifs, try a game | Available | Available |
| Search the bamboo notes and generate proposals | Local rules in the browser | The same local rules |
| Save projects | Optional encrypted workspace in this browser | Separate storage for the local origin |
| Generate review files | Browser downloads | Browser downloads and local builds |
| Use a cloud model or sync work | Disabled on Pages | Requires a separately configured Worker |
| Change the code or build an offline copy | View source on GitHub | Edit and rebuild from the checkout |

## Requirements

- A modern browser with IndexedDB and Web Crypto. Enable WebGL 2 for the interactive 3D viewer.
- Node.js 24 and pnpm 11 for development.
- No API key is needed for the demo, local retrieval, testing, or static builds.

| Component | Tested version |
| --- | --- |
| Node.js | `24.24.0` |
| pnpm | `11.25.0` |
| React | `19.3.1` |
| Vite | `6.4.6` |
| Three.js | `0.180.0` |

CI runs the web and mini program tests on Ubuntu, then builds the Pages site. Successful public `main` builds publish only `dist-pages/`.

```sh
npm install --global pnpm@11.25.0
pnpm --version
```

## Five-minute installation

Clone the repository, install the locked dependencies, and start the local studio.

```sh
git clone https://github.com/shangjing123/feiyi-studio.git
cd feiyi-studio
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by Vite, normally [http://127.0.0.1:5173/](http://127.0.0.1:5173/). To preview the public introduction with the same buttons as GitHub Pages, run `pnpm dev --mode pages`.

### Open the Feiyi Studio GUI

- **体验竹编案例** opens the sample research workspace without signing in.
- **资料** shows which passages inform the current project. Select just the second article to isolate the folding-fan design.
- **生成 4 款方案** displays ideas side by side. Use **3D 样品** on a physical proposal or try the interaction on a digital one.
- **选定此方案，进入评审** opens the detailed plan, costs, review checks, and export options.

Use **登录工作室 → 首次使用，创建工作室** for a persistent local project. Make a backup before clearing browser storage.

### Use Feiyi Studio from the command line

```sh
pnpm test
node --test wechat/test.mjs
pnpm build:pages
pnpm build:offline
```

The Pages build writes a static site with relative links and PDF character maps. Open `dist/index.html` after the offline build for a portable copy. External articles and optional model downloads still need a network connection.

### Configure an optional API key

The blank field is in [`.env.example`](.env.example). If you maintain a server deployment, copy the template only when the local file does not already exist.

```sh
cp -n .env.example .env.local
```

Fill in `OPENAI_API_KEY=` privately in `.env.local`. Supply it as the server-side `OPENAI_API_KEY` secret to [the Worker](worker/astra.js). The Worker also needs a `BUCKET` binding for quotas and an identity gateway that replaces client identity headers with verified values. A local file by itself does not provision that infrastructure. Never prefix the key with `VITE_` or put it in a browser bundle, public file, or issue.

## How to use the studio

### Research library

```text
体验竹编案例 → 资料 → 选择二期 → 查工序与材料 → 核对原文
```

Try asking the following question in Chinese.

```text
做折扇用什么材料？转折处的水波纹有什么限制？
```

The sample comes from [three fictional articles](https://shangjing123.github.io/feiyi-studio/forum/index.html). In your own workspace, import a PDF, DOCX, PPTX, or text file and verify the extracted fields before using them.

### Physical product design

```text
生成 4 款方案 → 3D 样品 → 选定此方案，进入评审 → 核对成本
```

```text
想给夜读的人做一款竹编氛围灯，只做实体周边，首批 100 件。
```

Check the lamp shade against its source. Compare the estimated labor time with a timed workshop sample before using the cost estimate.

### Interactive prototype

```text
只做虚拟游戏，用江南竹编的挑一压二设计一个节奏挑战。
```

Play through the prototype and check its five frames. Note where a first-time player needs a cue. Keep simulated results separate from real playtests.

### Review and handoff

```text
选定此方案，进入评审 → 核对工序和预算 → 登记依据 → 导出评审稿
```

An internal draft can retain unresolved questions. Check permissions before sharing a package. The [decision log](https://shangjing123.github.io/feiyi-studio/decision-log.html) explains who signs off on sampling and production.

## Local data and outputs

| Item | Default location or format |
| --- | --- |
| Guest case | Current page memory |
| Local studio | IndexedDB database `feiyi-private-v5` |
| Encrypted backup | Downloaded `.fyvault` file |
| Review draft | Markdown |
| Handoff package | ZIP with a brief, budget, drawings, and either `sample.glb` or `demo.html` |
| Static and offline builds | `dist-pages/` and `dist/` |

Keep your password and backup separately. The studio cannot recover a forgotten password. Downloaded reports may contain sensitive details. Inspect the text, images, and source permissions before sharing.

## License

This repository does not specify a project license. Contact the maintainer before redistributing the code or assets. Third-party libraries remain subject to their own licenses. The sample illustrations are concept artwork.

## Contributing

[Open an issue](https://github.com/shangjing123/feiyi-studio/issues) with the steps, expected result, actual result, and browser version. Reproduce the problem with the bamboo case when possible. Remove personal records and credentials. For a pull request, run both test commands and the Pages build above.
