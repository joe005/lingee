# 接入指南

组件库 `0.0.31` ｜ 图标库 `1.0.26`

## 安装

```bash
pnpm add lingee-ui lingee-icon
```

`lingee-icon` 与 `react` / `react-dom` 均为 `lingee-ui` 的 peerDependency，需消费方自行安装。

- React 要求：`^18.0.0 || ^19.0.0`
- 图标库要求：`>=1.0.0`

## 样式引入

组件样式不注入 JS，必须显式引入一次，否则组件完全无样式：

```tsx
import "lingee-ui/styles.css";
```

若只想复用 Design Token 变量而不使用组件：

```tsx
import "lingee-ui/tokens.css";
```

## Provider

`LingeeProvider` 内置 Toaster 挂载点与多语言上下文，在应用最外层包一次：

```tsx
import "lingee-ui/styles.css";
import { LingeeProvider } from "lingee-ui";

createRoot(document.getElementById("root")!).render(
  <LingeeProvider>
    <App />
  </LingeeProvider>,
);
```

未包 Provider 时 `toast.*` 不会显示，组件内置文案也无法本地化。

`locale` 接收**语言包对象**（不是 `"zh-CN"` 这样的字符串），默认中文，切换英文需显式传入 `enUS`（另有 `zhTW` / `msMY` / `idID` / `thTH`）：

```tsx
import { LingeeProvider, enUS } from "lingee-ui";

<LingeeProvider locale={enUS}>
  <App />
</LingeeProvider>;
```

需要在业务代码里复用组件库文案时，用 `useLocale()` 取完整语言包，或 `useComponentLocale("Pagination")` 取单个组件的片段。

## 主题切换

内置亮色（默认）、暗色、暖棕三套主题。给 `<html>` 设 `data-theme`，全部语义 Token 自动切换：

```ts
document.documentElement.setAttribute("data-theme", "dark");
```

| 主题 | `data-theme` | `color-scheme` |
|------|----------------|------------------|
| 亮色 | 不设，或 `light` | `light` |
| 暗色 | `dark` | `dark` |
| 暖棕 | `warm` | `light` |

暖棕是浅底主题，与亮色只有少数底色不同，差异项见 `references/tokens.md` 的「暖棕主题」。原生控件与滚动条按 `color-scheme` 绘制，它只认 `light` / `dark`，暖棕写 `light`。业务代码按主题分支时只认 `dark`，其余值（含 `warm`）按亮色处理，不要写成「不是 `light` 就是暗色」。

前提是组件与业务样式都只用语义层 `--lg-g-*` 变量。用了 primitives 或硬编码色值的地方不会跟随切换。

## 按需引入

以下子路径可单独导入，减小打包体积：

- `lingee-ui/button`
- `lingee-ui/tabs`
- `lingee-ui/toast`
- `lingee-ui/tooltip`
- `lingee-ui/popover`
- `lingee-ui/tree`
- `lingee-ui/skill`
- `lingee-ui/skill/*`

```tsx
import { Button } from "lingee-ui/button";
```

其余组件只能从 `lingee-ui` 根导入。

## 样式覆盖

类名为 `lg-` 前缀 + BEM，**不带哈希**，可被消费方直接覆盖：

```less
.lg-button--primary { border-radius: 4px; }
```

若你的项目用 CSS Modules，需用 `:global()` 包裹，否则类名会被哈希掉：

```less
.wrapper :global(.lg-button) { width: 100%; }
```

覆盖时优先改 Token 而非写死样式，以保持主题一致性。

## 图标用法

```tsx
import { Search, ArrowRight } from "lingee-icon";

<Search size={16} />
<ArrowRight size="1.5em" rotate={90} />
```

### Props（SvgIconProps）

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `size` | `number \| string` | `"1em"` | 宽高，随父级字号 |
| `color` | `string` | `"currentColor"` | 驱动 SVG 内所有 currentColor 路径 |
| `fill` | `string` | — | 直接作为根节点 fill，存在时覆盖 `color` |
| `rotate` | `number` | `0` | 顺时针旋转度数 |
| `spin` | `boolean` | `false` | 持续自转动画 |
| `className` | `string` | — | 自定义 class |
| `style` | `CSSProperties` | — | 自定义内联样式 |
| `ref` | `Ref` | — | 转发到 `SVGSVGElement` |

其余标准 SVG 属性（`color` / `fill` 除外）均可透传。

默认继承文字颜色，**优先用 CSS 控制颜色**：

```less
.icon-danger { color: var(--lg-g-fg-color-danger-default); }
```

### 其他引入方式

| 入口 | 用途 |
|------|------|
| `lingee-icon` | ESM，现代打包器（推荐） |
| `lingee-icon/es/Search` | 单图标 ESM 路径引入 |
| `lingee-icon/lib/Search` | 单图标 CJS 路径引入 |
| `lingee-icon/sprite.svg` | SVG Sprite，`<use href="#Search">` |

## SSR

组件均为客户端组件。在 Next.js App Router 中，包含 `LingeeProvider` 或交互组件的文件需标注 `"use client"`。
