---
name: lingee-ui-usage
description: 使用 lingee-ui 组件库与 lingee-icon 图标库开发 React 界面。当需要编写含按钮、表单、弹窗、表格、下拉、页签、图标等 UI 的 React/TypeScript 代码，或需要查询 lingee-ui 组件 API、Design Token 语义变量、可用图标名时触发。关键词：lingee-ui、lingee-icon、组件库、图标库、Design Token、语义变量、lg- 前缀、UI 组件。
metadata:
  lingeeUi: "0.0.31"
  lingeeIcon: "1.0.26"
  generatedBy: "gen-skill.mjs"
---

# lingee-ui 组件库使用技能

Kingdee Lingee 设计体系的 React 组件库（45 个组件）与图标库（1009 个图标）。
本技能面向**消费方项目**，只覆盖「如何用」，不含组件库内部开发约定。

- 组件库版本 `0.0.31` ｜ 图标库版本 `1.0.26`
- 组件在线预览：https://kingdee.github.io/lingee-ui/
- 图标在线预览：https://kingdee.github.io/lingee-icon/

## 使用前必读：与 antd 的关键差异

从 antd 迁移或凭直觉写代码时最容易踩的点：

| 场景 | 正确写法 | 错误写法 |
|------|---------|---------|
| Tooltip 内容 | `<Tooltip content="提示">` | ~~`title="提示"`~~ |
| Tooltip 延迟 | `delayDuration={300}`（毫秒） | ~~`mouseEnterDelay`~~ |
| Checkbox 回调 | `onChange={(checked: boolean) => {}}` | ~~`onChange={e => e.target.checked}`~~ |
| Button 原生 type | `htmlType="submit"` | ~~`type="submit"`~~ |
| Button 视觉变体 | `variant="primary"` | ~~`type="primary"`~~ |
| Dropdown / Popover | 组合式子组件 API | ~~`overlay` / `content` prop~~ |

## 接入

```bash
pnpm add lingee-ui lingee-icon
```

`lingee-icon` 是 `lingee-ui` 的 **peerDependency**，必须显式安装。

样式与 Provider 在应用入口引入一次：

```tsx
import "lingee-ui/styles.css";        // 必须，否则组件完全无样式
import { LingeeProvider } from "lingee-ui";

createRoot(el).render(
  <LingeeProvider>
    <App />
  </LingeeProvider>,
);
```

详细接入说明（主题切换、仅用 Token、样式覆盖、SSR）见 `references/setup.md`。

## 组件清单

| 组件 | 名称 | 说明 | 文档 | 按需导入 |
|------|------|------|------|---------|
| `Alert` | 消息通知 | 消息提示组件，用于页面中展示重要的提示信息。 | `alert.md` | — |
| `Avatar`、`AvatarGroup` | 头像 | 头像组件，用于展示用户头像或图标，支持图片、文字、默认图标三种形态。 | `avatar.md` | — |
| `Breadcrumb` | 面包屑 | 显示当前页面在系统层级结构中的位置，并提供返回之前层级的导航。 | `breadcrumb.md` | — |
| `Button` | 按钮 | 用于触发一个操作，是用户与系统交互的基础元素。 | `button.md` | ✓ |
| `Carousel`、`CarouselItem` | 轮播容器 | 水平轮播容器，用于在一屏内循环展示一组内容，支持自动播放、拖拽切换与圆点指示器。 | `carousel.md` | — |
| `Cascader` | 级联选择 | 逐级展开的多列菜单，用于选择省市区等层级路径。 | `cascader.md` | — |
| `Checkbox`、`CheckboxGroup` | 多选框 | 在一组选项中进行多项选择。 | `checkbox.md` | — |
| `ColorPicker` | 颜色选择器 | 用于选择颜色值的交互组件。 | `color-picker.md` | — |
| `DatePicker` | 日期选择器 | 用于选择日期的输入组件。 | `date-picker.md` | — |
| `Dialog` +5 个子组件 | 弹出窗 | 模态对话框，用于需要用户确认或填写信息的场景。支持声明式和命令式两种调用方式。 | `dialog.md` | — |
| `Divider` | 分割线 | 用于分隔内容区块，使页面结构更清晰。 | `divider.md` | — |
| `Drawer` | 抽屉 | 从屏幕边缘滑出的浮层面板，用于承载表单或详情内容。 | `drawer.md` | — |
| `Dropdown` +14 个子组件 | 下拉菜单 | 从指定方向弹出的操作菜单列表，支持图标、分组、危险操作、子菜单等。 | `dropdown.md` | — |
| `EllipsisTooltip` | 省略提示 | 单行省略文本，仅在真正被截断时才悬停显示完整内容。 | `ellipsis-tooltip.md` | — |
| `Empty`、`EmptyCard` | 空状态 | 当目标区域无数据时展示的空状态占位图，引导用户进行下一步操作。 | `empty.md` | — |
| `Flex` | 弹性布局 | 弹性布局容器，用于快速搭建横向/纵向排列，避免为简单布局单独写样式文件。 | `flex.md` | — |
| `Form` | 表单 | 数据录入和校验组件，支持垂直、水平、行内布局。 | `form.md` | — |
| `Image` | 图片预览 | 图片展示组件，支持点击放大预览、旋转、缩放等操作。 | `image.md` | — |
| `InfiniteScroll` | 无限滚动 | 列表滚动到底部自动加载下一页，内置并发去重、首屏续拉与失败熔断 | `infinite-scroll.md` | — |
| `Input` | 输入框 | 用于接收用户的文本输入。 | `input.md` | — |
| `Pagination` | 分页 | 当数据量较大时，使用分页拆分数据，方便用户快速定位。 | `pagination.md` | — |
| `PersonPicker` +5 个子组件 | 选人 | 组织人员选择器，支持组织层级下钻、远程搜索与已选汇总，数据由消费方注入。 | `person-picker.md` | — |
| `Popover` +5 个子组件 | 气泡弹出层 | 点击/悬停在元素上时弹出气泡式浮层，用于承载更多内容。 | `popover.md` | ✓ |
| `Progress` | 进度条 | 展示操作的当前进度，支持线性和环形两种形态。 | `progress.md` | — |
| `RadioGroup`、`RadioItem` | 单选 | 单选框组件，用于在一组互斥选项中选择一个。 | `radio.md` | — |
| `RangePicker` | 日期范围选择器 | 用于选择日期范围的输入组件。 | `range-picker.md` | — |
| `ScrollArea`、`ScrollBar` | 自定义滚动区域 | 自定义样式的滚动容器组件，提供美观的滚动条体验。 | `scroll-area.md` | — |
| `Select` | 选择器 | 下拉选择器，支持单选、多选、搜索和远程加载。 | `select.md` | — |
| `Sidebar` +31 个子组件 | 侧边栏 | 侧边栏复合组件，提供根容器、页签、导航项、分组、列表项、占位项与底栏，通过 Sidebar.xxx 组合使用。 | `sidebar.md` | — |
| `Skeleton` | 骨架屏 | 在数据加载完成前通过占位图形展示页面结构，降低用户等待焦虑。 | `skeleton.md` | — |
| `Slider` | 数值滑块 | 滑动输入器，用于在数值区间内进行选择。 | `slider.md` | — |
| `Spin` | 加载中 | 用于页面和区域的加载中状态指示器。 | `spin.md` | — |
| `Steps` | 步骤条 | 引导用户按照流程完成任务的导航条。 | `steps.md` | — |
| `Switch` | 开关 | 用于在两个互斥状态之间切换，如启用/禁用。 | `switch.md` | — |
| `Table` | 表格 | 用于展示行列数据的表格组件，支持排序、行选择、加载态等。 | `table.md` | — |
| `Tabs` | 页签 | 选项卡切换组件，支持多种风格变体和尺寸。 | `tabs.md` | ✓ |
| `Tag` | 标签 | 用于标记和分类的小型标签元素。 | `tag.md` | — |
| `Textarea` | 多行文本框 | 多行纯文本编辑控件，支持字数统计和自动高度。 | `textarea.md` | — |
| `TimePicker` | 时间选择器 | 用于选择时间的输入组件。 | `time-picker.md` | — |
| `Timeline`、`TimelineCard` | 时间轴 | 纵向展示按时间或流程先后排列的一组节点，可配合卡片承载节点详情。 | `timeline.md` | — |
| `toast` | 全局提示 | 命令式全局提示组件，用于操作反馈。 | `toast.md` | ✓ |
| `Tooltip` | 文字提示 | 鼠标悬停时显示的简短提示信息。 | `tooltip.md` | ✓ |
| `Tree` | 树形控件 | 用于展示层级结构数据，支持勾选、拖拽排序、异步加载与虚拟滚动。 | `tree.md` | ✓ |
| `TreeSelect` | 树选择 | 下拉面板中以树形结构选择单个节点。 | `tree-select.md` | — |
| `Upload` | 上传 | 文件上传组件，支持点击和拖拽上传。 | `upload.md` | — |

- 「文档」列对应 `references/components/` 下的文件名，含完整 Props 与示例
- 「按需导入」为 ✓ 的组件可写 `import { X } from "lingee-ui/{目录名}"`，其余从 `lingee-ui` 根导入
- **清单里没有的组件本库就是没有**，不要臆造组件名

## 选型决策

优先使用本库组件，**仅当本库确实没有对应组件时**才引入其他三方库。

| 需求 | 用这个 |
|------|--------|
| 鼠标悬浮的文字提示 | `Tooltip` |
| 悬浮/点击弹出的富内容浮层 | `Popover` |
| 点击弹出的操作菜单、选项列表 | `Dropdown` |
| 表单里的选择器 | `Select` |
| 删除等二次确认 | `Dialog.confirm()` |
| 侧滑面板 | `Drawer` |
| 操作后的轻提示 | `toast.success()` / `toast.error()` |
| 常驻的状态提示条 | `Alert` |
| 标签页切换 | `Tabs` |
| 无数据占位 | `Empty` |
| 加载中 | `Spin`（转圈） / `Skeleton`（占位骨架） |
| 分页 | `Pagination` |
| 自定义滚动条区域 | `ScrollArea` |

**禁止用绝对定位手写浮层**，一律用 `Tooltip` / `Popover` / `Dropdown` / `Drawer`。

## 图标

```tsx
import { Search, Trash } from "lingee-icon";

<Search size={16} />
<Trash size={16} className="danger-icon" />
```

图标默认 `size="1em"`、`color="currentColor"`，即随父级字号与文字颜色走，
所以**优先用 CSS 控制颜色**而不是传 `color` prop。

完整 Props 见 `references/setup.md`，1009 个图标的名称与中文语义索引见 `references/icons.md`。
选图标时必须从索引中查找，**不要凭猜测写图标名**，也不要从 `@ant-design/icons`、`lucide-react` 等其他库引入。

## 颜色：优先用语义 Token

两条铁律：

1. **禁止使用 primitives 色板变量**（`--lg-primary-600`、`--lg-black-82`），它们不随主题切换，这条没有例外
2. 优先用语义层 `--lg-g-*` 变量，按 CSS 属性选前缀：

| CSS 属性 | Token 前缀 |
|----------|-----------|
| `color` / `fill` / `stroke` | `--lg-g-fg-color-*` |
| `background` / `background-color` | `--lg-g-bg-color-*` |
| `border-color` / `border` / `outline` | `--lg-g-border-color-*` |

常用 Token（色值列为亮色下的实际取值，仅供比对，不要写进代码）：

| 用途 | Token | 亮色值 |
|------|-------|--------|
| 文本-标题/正文 | `var(--lg-g-fg-color-black-strong)` | `rgba(0, 0, 0, 0.82)` |
| 文本-次要 | `var(--lg-g-fg-color-black-muted)` | `rgba(0, 0, 0, 0.64)` |
| 文本-辅助说明 | `var(--lg-g-fg-color-black-default)` | `rgba(0, 0, 0, 0.46)` |
| 文本-禁用/占位 | `var(--lg-g-fg-color-black-faint)` | `rgba(0, 0, 0, 0.28)` |
| 文本-品牌色 | `var(--lg-g-fg-color-primary-default)` | `#495DFF` |
| 文本-危险 | `var(--lg-g-fg-color-danger-default)` | `#F12234` |
| 文本-白色 | `var(--lg-g-fg-color-white-heavy)` | `#FFFFFF` |
| 背景-白色 | `var(--lg-g-bg-color-white-heavy)` | `#FFFFFF` |
| 背景-极浅灰 | `var(--lg-g-bg-color-black-faint)` | `rgba(0, 0, 0, 0.03)` |
| 背景-浅灰 | `var(--lg-g-bg-color-black-subtle)` | `rgba(0, 0, 0, 0.06)` |
| 背景-中灰 | `var(--lg-g-bg-color-black-muted)` | `rgba(0, 0, 0, 0.12)` |
| 背景-品牌实色 | `var(--lg-g-bg-color-primary-default)` | `#495DFF` |
| 背景-品牌浅底 | `var(--lg-g-bg-color-primary-translucent-soft)` | `rgba(109, 128, 255, 0.08)` |
| 背景-危险实色 | `var(--lg-g-bg-color-danger-default)` | `#F12234` |
| 边框-默认 | `var(--lg-g-border-color-black-soft)` | `rgba(0, 0, 0, 0.08)` |
| 边框-中等 | `var(--lg-g-border-color-black-muted)` | `rgba(0, 0, 0, 0.12)` |
| 边框-强调 | `var(--lg-g-border-color-black-moderate)` | `rgba(0, 0, 0, 0.18)` |
| 边框-品牌 | `var(--lg-g-border-color-primary-default)` | `#495DFF` |
| 边框-危险 | `var(--lg-g-border-color-danger-default)` | `#F12234` |

主题给 `<html>` 设 `data-theme` 即自动切换：暗色为 `dark`，暖棕为 `warm`，不设为亮色，无需额外处理。

### 已废弃的错拼 Token

以下 Token 早期从设计源文件带入了拼写错误，现已提供正确拼写。错拼名作为兼容别名保留、与正确名同值，
但**会在后续版本移除**。改动存量代码时顺手换成正确名：

- `var(--lg-g-fg-color-black-faint)` ← 用这个，不要写 `--lg-g-fg-color-black-aint`
- `var(--lg-g-fg-color-indigo-default)` ← 用这个，不要写 `--lg-g-fg-color-indigo-defauit`
- `var(--lg-g-fg-color-lime-default)` ← 用这个，不要写 `--lg-g-fg-color-lime-defauit`
- `var(--lg-g-fg-color-violet-default)` ← 用这个，不要写 `--lg-g-fg-color-violet-defauit`
- `var(--lg-g-bg-color-emerald-translucent-soft)` ← 用这个，不要写 `--lg-g-bg-color-emeraid-translucent-soft`

在旧代码里看到错拼名不要照抄延用，也不要把两者当成不同的 Token。

### 硬编码色值的允许场景

语义层覆盖不到时可以写硬编码，但只限这两种情况：

- **Token 表里查不到所需颜色** —— 写硬编码并加注释标明来源（如设计稿标注值），同时告知用户缺口
- **任何主题下都不变的装饰性颜色** —— 如品牌插画、固定配色的图表系列色

其余场景一律用语义 Token。**注意**：查不到 Token 时可以硬编码，但**不能自行新增 `--lg-g-*` 变量、也不能退回 primitives**。

### 拿设计稿色值找 Token

设计稿给的是 hex 时，到 `references/tokens.md` 搜该 hex，表格含亮/暗两列最终色值，可直接反查。

全量 234 个语义 Token 见 `references/tokens.md`。

## 查阅详细 API

需要某个组件的完整 Props 时，读 `references/components/{目录名}.md`（目录名见组件清单表）。
不要凭记忆猜 Props，本库 API 与 antd 存在差异。

| 文件 | 内容 |
|------|------|
| `references/setup.md` | 安装、样式引入、Provider、主题切换、样式覆盖、图标 Props |
| `references/components/*.md` | 逐组件 API 表 + 最小示例 |
| `references/tokens.md` | 全量语义 Token（含亮 / 暗色值与暖棕差异项，可按 hex 反查） |
| `references/icons.md` | 全量图标索引（含中文语义） |
