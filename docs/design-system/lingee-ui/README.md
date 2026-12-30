# Lingee Design（lingee-ui）参考包

本目录是从官方组件库 **Lingee Design (`lingee-ui@0.0.31`)** 与图标库 **`lingee-icon@1.0.26`** 沉淀的离线参考包，供本原型工程的设计师、开发者和 AI 编程代理在画页面、写样式和评审交互时查阅。

- **组件在线预览**：https://kingdee.github.io/lingee-ui/#/overview
- **图标在线预览**：https://kingdee.github.io/lingee-icon/
- **官方仓库 / 包**：`kingdee/lingee-ui` · npm `lingee-ui@0.0.31`（最新预发布 `0.0.32-beta.0`，2026-12-16 补充 `AIBadge` 的 `lightblue` / `pink` 两个预设色，需配合 `lingee-icon` 升级）
- **快照版本与计数**：见 [VERSION.json](VERSION.json)（45 个组件文档、234 个语义 Token、1009 个图标索引）

## 本原型怎么使用（重要）

`02 lingee原型` 是**纯 HTML + CSS + ES Modules** 的 Vite 单文件原型（不引入 React 运行时），因此**不要在本仓库 `npm install lingee-ui` 或直接写 JSX**。正确用法如下：

1. **查规范与 API**：画页面前查本目录 [SKILL.md](SKILL.md)、[AGENTS-SNIPPET.md](AGENTS-SNIPPET.md) 与 [references/components/](references/components/) 下对应组件文档（完整 Props、交互状态、尺寸规格与与 Ant Design 的差异）。
2. **查语义色与图标**：色值反查用 [references/tokens.md](references/tokens.md)；图标命名与中文语义查 [references/icons.md](references/icons.md)（原型内用内联 SVG，可参考 `src/assets/icons/README.md`）。
3. **写页面代码**：统一使用本原型单一真相源 [`src/styles/tokens.css`](../../../src/styles/tokens.css) 和可复用样式原语 [`src/styles/parts/shared-primitives.css`](../../../src/styles/parts/shared-primitives.css)（`.ui-*`），下拉选择必须走 `initSelectDropdowns`。
4. **看映射与例外**：原型短令牌与 `lingee-ui` `--lg-g-*` 变量、45 组件与原型实现的完整映射，以及本原型保留纯浅色等差异口径，统一以根目录 [`DESIGN.md`](../../../DESIGN.md) 为准。

## 目录结构

| 文件/目录 | 用途 |
| --- | --- |
| `VERSION.json` | 沉淀时的 `lingee-ui` / `lingee-icon` 版本与组件、图标计数 |
| `SKILL.md` | 官方 `lingee-ui-usage` 速查（含与 Ant Design 的关键差异、选型表、色值规则） |
| `AGENTS-SNIPPET.md` | 官方 45 组件与语义 Token 速查表 |
| `references/tokens.md` | 234 个语义 Token（`--lg-g-*`）亮色 / 暗色 / 暖棕全表与废弃错拼别名 |
| `references/icons.md` | 1009 个 `lingee-icon` 图标名与中文语义索引 |
| `references/setup.md` | 官方 React 消费方接入说明（供原型交接给研发核对） |
| `references/components/*.md` | 45 个组件的完整 Props、行为说明与约束 |

## 官方非颜色基础变量（来自 `lingee-ui@0.0.31/dist/tokens.css`）

仅作对照查阅；本原型样式仍统一引用 `src/styles/tokens.css` 中的短命名变量：

- **间距 `--lg-spacing-*`**：`3x-small: 2px`、`2x-small: 4px`、`1-5x-small: 6px`、`x-small: 8px`、`0-5x-small: 10px`、`small: 12px`、`medium: 16px`、`large: 20px`、`0-5x-large: 24px`、`x-large: 28px`、`2x-large: 36px`、`3x-large: 48px`、`4x-large: 72px`
- **圆角 `--lg-radius-*`**：`small: 4px`、`medium: 6px`、`x-medium: 8px`、`large: 12px`、`x-large: 16px`、`2x-large: 20px`、`3x-large: 24px`、`4x-large: 28px`、`5x-large: 32px`、`circle / pill: 999px`
- **字号 `--lg-font-size-*`**：`10 / 12 / 14 / 16 / 18 / 20 / 24 / 28 / 32 / 36 / 48 / 72px`
- **行高 `--lg-line-height-*`**：`15 / 18 / 22 / 24 / 28 / 30 / 36 / 42 / 48 / 54 / 72 / 108px`
- **动效**：`--lg-transition-duration: .2s`、`--lg-transition-timing: cubic-bezier(.645, .045, .355, 1)`
- **常用基础面背景（亮色 / 暖棕）**：画布 `--lg-g-bg-color-page-default`（`#F7F7FA` / `#F5F5F2`）、侧栏 `--lg-g-bg-color-navigation`（`#F1F1F6` / `#F0EFEB`）

> 在线站点 `https://kingdee.github.io/lingee-ui/` 的基础规范还包含 `Motion`、`Shadow`、`AIBadge`、`Bridge`（宿主桥），后续升级组件库时按需同步。

## 更新本参考包

当 `lingee-ui` 发布新稳定版时，在临时目录拉取最新 npm 包并覆盖本目录（不要在原型仓安装依赖）：

```bash
npm pack lingee-ui@latest --pack-destination /tmp
mkdir -p /tmp/lingee-ui-extract
tar -xzf /tmp/lingee-ui-*.tgz -C /tmp/lingee-ui-extract --strip-components=1
cp -R /tmp/lingee-ui-extract/skill/. docs/design-system/lingee-ui/
```

更新后同步核对 `DESIGN.md` 中的映射表与 `VERSION.json`，并运行 `npm run check && npm run review && npm run build`。
