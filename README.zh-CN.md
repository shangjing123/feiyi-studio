<p align="center">
  <img src="docs/assets/feiyi-studio-gui.png" alt="非遗造物局对比竹编首饰盒和布袋，展示依据、目标客群与单件成本" width="920">
</p>

<h1 align="center">Feiyi Studio · 非遗造物局</h1>

<p align="center">
  一个优先在本机运行的非遗文化产品策划工作台。<br>
  把工坊笔记整理成四款提案，旋转查看样品，试玩互动原型，再把问题和图纸一起交给工坊。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0b6ff4?style=flat-square&amp;logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square&amp;logo=node.js&amp;logoColor=white" alt="Node.js 24">
  <img src="https://img.shields.io/badge/local--first-IndexedDB-168f91?style=flat-square" alt="Local-first IndexedDB">
  <img src="https://img.shields.io/badge/Three.js-0.180.0-ad3727?style=flat-square&amp;logo=threedotjs&amp;logoColor=white" alt="Three.js 0.180.0">
  <a href="https://github.com/shangjing123/feiyi-studio/actions/workflows/ci.yml"><img src="https://github.com/shangjing123/feiyi-studio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/feiyi-studio/"><strong>在线体验</strong></a>
  ·
  <a href="#五分钟安装"><strong>五分钟安装</strong></a>
  ·
  <a href="https://github.com/shangjing123/feiyi-studio/issues"><strong>反馈问题</strong></a>
</p>

> [!NOTE]
> 打开[江南竹编案例](https://shangjing123.github.io/feiyi-studio/?demo=bamboo)，点 **生成 4 款方案**，就能对照三期虚构的工坊记录查看不同设计。访客体验无需注册或 API Key，刷新后会重置。[English](README.md)

> [!IMPORTANT]
> **设计预览**。报价、工时、图样和模拟反馈都需要核实。打样前请和工坊确认材料、尺寸及可行性，生产或上线前请由相关负责人核对授权和验收记录。

## 什么是非遗造物局？

竹编首饰盒的盖面磨坏了，能不能只换一块编片？[第三期工坊记录](https://shangjing123.github.io/feiyi-studio/forum/paper3.html)里有个做法，退下压圈，从对角两个起片口取出旧编片。工作台把这段出处留在提案旁边，方便设计师和工坊一起验证拆换是否顺手。

你可以先用内置案例试做，也可以创建带密码的本机工作室，导入自己的研究资料。公开网页使用本机检索和设计规则。云端同步与模型对话需要单独部署带身份验证的服务端。

## 五个组件

| 组件 | 日常用途 | 产出 |
| --- | --- | ---: |
| [资料知识库](src/LibraryStudio.jsx) | 导入研究资料，勾选原文，核对材料、技法、纹样和限制。 | 原文片段 |
| [方案推演](src/engine.js) | 按人群和预算比较实体产品与数字体验。 | 4 款提案 |
| [3D 展厅](src/Showroom.jsx) | 旋转样品、更换纹样、拆解结构。 | 12 种器型 |
| [互动原型](src/Experience.jsx) | 实际试玩，检查从教学到反馈的每一步。 | 5 帧分镜 |
| [评审与交付](src/GatePanel.jsx) | 核算成本、登记依据、整理工坊或开发团队需要的资料。 | Markdown / ZIP |

[3D 展厅](https://shangjing123.github.io/feiyi-studio/#gallery=8)内有五组工艺样例。[微信小程序](wechat/)共用部分推演逻辑，工作室数据单独保存在设备上。

## 在线体验与本地安装

| 能力 | 在线体验 | 本地安装 |
| --- | --- | --- |
| 浏览展品、更换纹样、试玩互动 | 可用 | 可用 |
| 检索竹编记录、生成提案 | 在浏览器中处理 | 相同的本机规则 |
| 保存个人项目 | 可创建浏览器加密工作室 | 本地地址拥有独立的存储空间 |
| 生成评审文件 | 浏览器下载 | 浏览器下载，也可自行构建 |
| 云端模型和同步 | Pages 未启用 | 需要另行配置 Worker |
| 修改源码和构建离线版 | 在 GitHub 查看源码 | 可编辑与构建 |

## 环境要求

- 现代浏览器，支持 IndexedDB 和 Web Crypto。交互式 3D 预览需要 WebGL 2。
- 本地开发使用 Node.js 24 和 pnpm 11。
- 案例、本机检索、自动化测试和静态构建都可以不填 API Key。

| 组件 | 验证版本 |
| --- | --- |
| Node.js | `24.24.0` |
| pnpm | `11.25.0` |
| React | `19.3.1` |
| Vite | `6.4.6` |
| Three.js | `0.180.0` |

GitHub Actions 在 Ubuntu 上运行 Web 和小程序测试，再构建静态站。公开仓库的 `main` 分支通过检查后，仅发布 `dist-pages/`。

```sh
npm install --global pnpm@11.25.0
pnpm --version
```

## 五分钟安装

```sh
git clone https://github.com/shangjing123/feiyi-studio.git
cd feiyi-studio
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址，通常为 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。如果想预览与 GitHub Pages 一样的介绍页，使用 `pnpm dev --mode pages` 启动。

### 打开工作台

- **体验竹编案例** 可直接进入访客工作台。
- **资料** 可以查看本轮引用。只勾选第二期，就能单独研究水波纹折扇。
- **生成 4 款方案** 可以比较设计。实体提案可查看 **3D 样品**，数字提案可试玩。
- **选定此方案，进入评审** 可以核算预算、检查待办、导出文件。

需要长期保存时，选择 **登录工作室 → 首次使用，创建工作室**。清除浏览器数据前请下载加密备份。

### 从命令行运行

```sh
pnpm test
node --test wechat/test.mjs
pnpm build:pages
pnpm build:offline
```

Pages 版包含相对路径的资源和 PDF 字符映射。离线版构建后，可直接打开 `dist/index.html`。访问外部文章或下载可选模型仍需要网络。

### 填写 API Key（可选）

配置模板在根目录的 [`.env.example`](.env.example)。仅在准备部署服务端时需要配置。下列命令会保留已有的本机文件。

```sh
cp -n .env.example .env.local
```

在本机 `.env.local` 的 `OPENAI_API_KEY=` 后填写密钥。部署时，将同名变量作为服务端 Secret 绑定给 [Worker](worker/astra.js)。Worker 还需要 `BUCKET` 存储配额记录，并由可信身份网关覆盖客户端提交的身份头。只填写本机文件不会开启云端服务。不要加 `VITE_` 前缀，也不要把密钥放入前端、公开文件或 Issue。

## 怎样使用工作台

### 资料知识库

```text
体验竹编案例 → 资料 → 勾选二期 → 查工序与材料 → 核对原文
```

试着问一句。

```text
做折扇用什么材料？转折处的水波纹有什么限制？
```

案例来自[三篇虚构文章](https://shangjing123.github.io/feiyi-studio/forum/index.html)。在自己的工作室里，可以导入 PDF、DOCX、PPTX 或纯文本，核对提取结果后再用于设计。

### 实体文创

```text
生成 4 款方案 → 3D 样品 → 选定此方案，进入评审 → 核对成本
```

```text
想给夜读的人做一款竹编氛围灯，只做实体周边，首批 100 件。
```

把灯面设计与原文对照，记录工坊实际编织一片灯面所需的时间，再更新成本。

### 数字互动

```text
只做虚拟游戏，用江南竹编的挑一压二设计一个节奏挑战。
```

逐帧检查引导、挑战和反馈，记录新玩家在哪一步需要提示。请将模拟结果和真机试玩记录分开。

### 评审与交付

```text
选定此方案，进入评审 → 核对工序和预算 → 登记依据 → 导出评审稿
```

内部稿可以列出待核实的问题。交付前请核对外发许可。[决策日志](https://shangjing123.github.io/feiyi-studio/decision-log.html)说明了试制和生产分别由谁确认。

## 本地数据与输出

| 内容 | 默认位置或格式 |
| --- | --- |
| 访客案例 | 当前页面内存 |
| 本机工作室 | IndexedDB 数据库 `feiyi-private-v5` |
| 加密备份 | 下载的 `.fyvault` 文件 |
| 评审稿 | Markdown |
| 交付包 | ZIP，含说明、预算、图稿及 `sample.glb` 或 `demo.html` |
| 静态站与离线版 | `dist-pages/` 和 `dist/` |

请分开保管备份与密码。密码丢失后无法解密。导出文件可能含有敏感资料，分享前请检查文字、图片及授权范围。

## 许可

本仓库暂未指定项目许可证。重新分发代码或素材前，请联系维护者确认许可。第三方依赖沿用各自的许可证。示例图片为概念示意图。

## 参与贡献

欢迎[提交问题](https://github.com/shangjing123/feiyi-studio/issues)，附上操作步骤、预期结果、实际结果和浏览器版本。尽量用竹编案例复现，移除个人资料和凭据。提交代码前请运行上述两组测试和 Pages 构建。
