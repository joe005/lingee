# Lingee Design System

本文件是 Lingee 高保真原型的项目级视觉与交互规范，回答“界面应该长什么样、用哪个令牌和组件”。供设计师、开发者和 AI 编程代理使用。

## 新原型默认速查卡

- **组件库唯一基准**：全站界面对齐 **Lingee Design**（`lingee-ui@0.0.31` / `lingee-icon@1.0.26`，[在线文档](https://kingdee.github.io/lingee-ui/#/overview)），离线完整参考包已沉淀在 [`docs/design-system/lingee-ui/`](docs/design-system/lingee-ui/README.md)（45 个组件 API、234 个语义 Token、1009 个图标索引）。本原型为纯 HTML/CSS/ESM，**不安装 React 运行时**，新页面与新弹窗一律对照该参考包选型，并优先用 `src/styles/parts/shared-primitives.css`（`.ui-*`）落地。
- **双品牌蓝分工**：主品牌与主操作蓝用 `--brand`（`#495dff`，主按钮/开关/选中态）；进行中与信息态蓝用 `--status-processing`（`#2970ff`），不再称第二品牌色。
- **纯浅色**：灰画布 `--canvas-bg` 承载白卡 `--bg`；不支持暗色模式。
- **间距（4px 栅格）**：区块/卡片/布局只用 `--space-1`..`--space-6`（`4/8/12/16/20/24px`）；`6px`/`10px` 仅允许控件 `padding` 与行内紧凑 `gap`，`margin` 严守 4px 栅格。
- **圆角口径**：卡片/弹窗 `--r-card` / `--r-modal`（`24px`），面板 `--r-panel`（`20px`），品牌主按钮 `--r-lg`（`12px`），芯片/搜索 `--r-control`（`10px`），常规按钮/输入框 `--r-md`（`8px`），紧凑块 `--r-sm`（`6px`），小标签 `--r-xs`（`4px`），胶囊 `--r-pill`（`999px`）。
- **高度与字号**：主控件 `--control-h`（`36px`），紧凑控件 `--control-h-sm`（`32px`），行内按钮 `28px`；字号仅用 `--font-size-12/14/16/18/20`（不加 `13px`）。
- **层级阶梯**：吸顶 `--z-sticky`（`20`）< 抽屉 `--z-drawer`（`210`）< 弹窗 `--z-modal`（`450`）< 浮层 `--z-popover`（`500`）< 提示 `--z-toast`（`1500`）。
- **默认原语**：新页面与新弹窗优先复用 `parts/shared-primitives.css` 的 `.ui-row` / `.ui-between` / `.ui-stack` / `.ui-ellipsis` / `.ui-btn` / `.ui-tag` / `.ui-dialog` / `.ui-input` / `.ui-textarea` / `.ui-field` / `.ui-switch` / `.ui-checkbox` / `.ui-radio` / `.ui-tabs` / `.ui-alert` / `.ui-card` / `.ui-divider` / `.ui-avatar` / `.ui-empty` / `.ui-progress` / `.ui-table` / `.ui-steps` / `.ui-skeleton`。
- **5 条硬禁止**：① 禁新增 `#hex`/`rgb()/rgba()` 与字面阴影；② 禁新增 `!important`；③ 禁新增 `z-index >= 9000`；④ 禁裸写 `<select>`（须用 `initSelectDropdowns`）；⑤ 禁新增 `3/5/7/9/14px` 圆角、非标字号及无依据静态内联 `style=`。

## 新页面 / 新弹窗标准骨架

```html
<!-- 新页面头部与卡片内容 -->
<section class="ui-stack ui-gap-4">
  <header class="ui-between">
    <div class="ui-row ui-gap-3">
      <h2 class="ui-ellipsis">页面标题</h2>
      <span class="ui-tag ui-tag--processing">进行中</span>
    </div>
    <div class="ui-row ui-gap-2">
      <button type="button" class="ui-btn ui-btn--secondary">次要操作</button>
      <button type="button" class="ui-btn ui-btn--brand">新建</button>
    </div>
  </header>
  <div class="ui-stack ui-gap-4">
    <!-- 列表项或卡片内容；长文本加 .ui-ellipsis -->
  </div>
</section>

<!-- 新弹窗外壳（默认 720px，可选 --sm 640 / --lg 800 / --xl 960） -->
<div class="ui-dialog" role="dialog" aria-modal="true" hidden>
  <div class="ui-dialog__panel">
    <div class="ui-dialog__header">
      <h3 class="ui-dialog__title">弹窗标题</h3>
      <button type="button" class="ui-dialog__close" aria-label="关闭">×</button>
    </div>
    <div class="ui-dialog__body ui-stack ui-gap-3">
      <!-- 表单内容；下拉选择外包 .shared-select-host 并调用 initSelectDropdowns -->
    </div>
    <div class="ui-dialog__footer">
      <button type="button" class="ui-btn ui-btn--ghost">取消</button>
      <button type="button" class="ui-btn ui-btn--primary">确定</button>
    </div>
  </div>
</div>
```

## 原型令牌 ↔ Lingee UI (0.0.31) 官方变量映射表

核对基准：官方 `lingee-ui@0.0.31` / `lingee-icon@1.0.26`（完整 234 语义变量见 [`docs/design-system/lingee-ui/references/tokens.md`](docs/design-system/lingee-ui/references/tokens.md)）。原型保持短命名与纯浅色单一真相源，**不引入** lg-g-* 长变量名、primitives 色板与暗色/暖棕多套主题；交接给研发时按下表对照。

| 类别 | 原型令牌 | 当前值 | Lingee UI 对应语义变量（纯文本） | 差异说明 |
| --- | --- | --- | --- | --- |
| 主品牌蓝 | `--brand` | `#495dff` | lg-g-bg-color-primary-default / fg-color-primary-default | 双端同值，用于主按钮/开关/选中态 |
| 品牌交互态 | `--brand-hover` / `--brand-active` | `#3a5eff` / `#1a5cff` | lg-g-bg-color-primary-low (#6D80FF) / emphasis (#3B47F2) | 存量主按钮保持原值；`--create-hover/active` 与官方同值 |
| 画布背景 | `--canvas-bg` | `#f7f7fa` | lg-g-bg-color-page-default | 亮色同值（官方另有暖棕 `#F5F5F2` 与暗色 `#121214`） |
| 侧栏背景 | `--nav-bg` | `#f1f1f6` | lg-g-bg-color-navigation | 亮色同值 |
| 正文强黑 | `--neutral-700` | `rgba(0, 0, 0, 0.82)` | lg-g-fg-color-black-strong | 官方正文标准色 |
| 标题极黑 | `--neutral-900` | `rgba(0, 0, 0, 0.94)` | lg-g-fg-color-black-intense | 官方标题色 |
| 次要文字 | `--text-muted` | `rgba(0, 0, 0, 0.64)` | lg-g-fg-color-black-muted | 双端同值 |
| 进行中蓝 | `--status-processing` | `#2970ff` | lg-g-fg-color-blue-default | 仅作进行中/信息态蓝，不再称第二品牌色 |
| 待评审橙 | `--status-review` | `#ff7700` | lg-g-fg-color-warning-default | 与官方 warning 同值 |
| 成功状态 | `--status-success` | `#078e3b` | lg-g-fg-color-success-emphasis (default 为 #04B545) | 浅底文字取 emphasis 保证可读性 |
| 警告状态 | `--status-warning` | `#ff5522` | lg-g-fg-color-warning-default (#FF7700) / low (#FF8D42) | 原型偏橙红，用于高风险警示标签 |
| 错误状态 | `--status-error` | `#f12234` | lg-g-fg-color-danger-default | 双端同值 |
| 中性状态 | `--status-neutral` | `rgba(0, 0, 0, 0.64)` | lg-g-fg-color-black-muted | 搭配 `--status-neutral-bg`（8% 浅底） |
| 正文基准 | `--font-size-14` | `14px` | lg-font-size-small-14 | 与官方字号刻度一致；原型不新增 13px |
| 卡片圆角 | `--r-card` | `24px` | lg-radius-3x-large (24px) | 双端一致 |
| 弹窗圆角 | `--r-modal` | `24px` | lg-radius-3x-large (24px) | 双端一致 |
| 品牌主按钮圆角 | `--r-lg` | `12px` | lg-radius-large (12px) | 对应 Button `lg`（36px 高） |
| 控件圆角 | `--r-control` | `10px` | — | 原型芯片/搜索专用，避免与 `--r-xl`（16px）冲突 |
| 弹窗阴影 | `--modal-shadow` | `0 18px 48px rgba(15, 23, 42, 0.14), 0 4px 12px rgba(15, 23, 42, 0.06), 0 0 0 1px rgba(15, 23, 42, 0.06)` | 0 16px 48px #0000001f, 0 4px 16px #00000014 | 原型额外保留 1px 轻描边底影 |
| 主控件高度 | `--control-h` | `36px` | Button lg (36px) / Input sm (32px) md (40px) | 原型默认表单输入框 36px，.ui-input--lg 为 40px |
| 弹窗默认宽 | — | 表单 `720px` / 确认 `460px` | Dialog default (460px) | .ui-dialog__panel--xs 对齐官方 460px 确认窗 |
| 主题模式 | — | 纯浅色 | light / dark / warm | 原型仅保留纯浅色，不引入暗色或暖棕 |

## 规范边界与来源

| 文档 | 负责内容 |
| --- | --- |
| `DESIGN.md`（本文件） | 是什么：令牌角色、刻度、组件索引、可做与禁止 |
| [`lingee-prototype-design` skill](.agents/skills/lingee-prototype-design/SKILL.md) | 怎么做：改界面时的取证、实现和核对流程 |
| [`AGENTS.md`](AGENTS.md) | 协作流程：文件归属、归档保护、验证与提交 |
| [`docs/design-system/lingee-ui/`](docs/design-system/lingee-ui/README.md) | 官方组件库参考包：`lingee-ui@0.0.31` 45 组件 API、234 语义 Token、1009 图标索引 |
| Figma「[开发-研发协同](https://www.figma.com/design/78ab5eHLqAvUtnYqyzfHSC/)」 | 目标视觉：本文件「目标」类规格的来源；本地截图在 `design-ref/figma/`（不入库） |

- 视觉令牌唯一来源是 [`src/styles/tokens.css`](src/styles/tokens.css)。本文件的色值表由 `npm run check` 与其比对，改令牌时同步改表。
- 页面实现以目标页源码和共享组件为最终依据；本文件与源码冲突时，先修正本文件或在改动说明中写明局部例外。
- Design System 预览页 [`src/views/design.html`](src/views/design.html) 用于查找已有模式，其中的历史内联值不作为取值依据。
- 页面行为和业务状态以 [`docs/README.md`](docs/README.md) 下的模块需求文档为准。

## 目标方向与现状基线

**目标方向**：Figma 设计稿是全站目标视觉——灰色画布上放无边框白卡，页面级切换用分段页签，主要控件统一 36px 高。本文件中标注“目标”的令牌和规格都来自设计稿，新页面和改版页面按目标做；旧页面逐页迁移，不批量替换。设计稿数值目前来自截图测量，圆角和阴影为估算，拿到 Figma 变量后校准。

**偏离设计稿的决定**：描述类文字设计稿用 `#898989`（对比度约 3.4），本规范仍用 `--text-secondary`（4.54）保证可读。

### 现状基线

当前样式（`src/styles/parts/`，不含归档）存在大量历史偏离，例如 258 种字面色值、28 种字号、`650` 字重、87 处字面阴影、64 处 `!important`、45 处渐变和 10 余个断点。

- **存量偏离不是参照。** 相邻代码里的字面色值、半像素字号、非刻度圆角不能作为“同类页面已有写法”复制。
- **新增和修改的规则必须符合本文件的刻度和令牌。** 只在本次改动的规则内收敛，不批量改旧页面。
- 确需使用刻度外的值时，在改动说明中写明原因，作为局部例外。

## 产品气质

Lingee 是面向企业工作与 AI 开发协作的工作台：人和智能体在同一个任务流里分工、评审和交付。界面应清晰、可靠、克制、高效。

- 浅色企业界面：灰色画布（`--canvas-bg`）承载白色卡片和面板，靠底色差和轻阴影分层，少用边框；不支持暗色模式，不要自行添加。
- 紧凑但可读的信息密度，服务于扫描、比较和连续操作。
- 蓝色品牌色只用于主要动作和当前选择；业务状态用下方的语义色和任务状态底色。
- 智能体是协作对象而不是装饰：智能体头像、阶段、产物和评审状态沿用现有数据与组件表达。
- 列表用于扫描和比较，卡片用于独立对象摘要；不为视觉变化强行更换载体。

## 色彩

按含义选令牌，不在组件中写死色值，不借用不相关业务令牌凑颜色。对比度以白底计算。

### 基础色

| 角色 | 令牌 | 当前值 | 用途 | 限制 |
| --- | --- | --- | --- | --- |
| 品牌主色 | `--brand` | `#495dff` | 主按钮、选中态、链接、重点操作 | 白字对比 4.89，可放 13px 以上按钮文字 |
| 品牌悬停/按下 | `--brand-hover` / `--brand-active` | `#3a5eff` / `#1a5cff` | 品牌控件交互状态 | 只用于交互状态 |
| 新建按钮交互 | `--create-hover` / `--create-active` | `#6d80ff` / `#3b47f2` | 参考 devtest 新建按钮的悬停 / 按下色 | 仅新建主入口 |
| 品牌浅色 | `--brand-fill` | `#eef3ff` | 选中行、浅色标签、强调背景 | — |
| 正文 | `--text` | `#2d2d2d` | 标题、正文、主要控件文字 | — |
| 次要文字 | `--text-muted` | `rgba(0, 0, 0, 0.64)` | 需要弱化但必须可读的说明 | 名称为历史命名，实际比 `--text-secondary` 更深（6.69） |
| 辅助文字 | `--text-secondary` | `#767676` | 描述、表头、次级按钮文字 | 对比 4.54，是可读文字的最浅档 |
| 字段标签 | `--text-label` | `#8a8a8a` | 管理平台字段标签 | 对比 3.45，仅用于有字段值相邻的短标签 |
| 弱文字 | `--text-soft` | `#b8b8b8` | 占位符、禁用态、计数、分隔符号、装饰图标 | 对比 1.98；**不得用于需要阅读的信息**（时间、上下文、说明），这类改用 `--text-secondary` |
| 页面背景 | `--bg` / `--sidebar-bg` | `#ffffff` / `#fbfbfb` | 内容区、侧栏 | — |
| 填充 | `--fill-1` / `--fill-2` | `#fafafa` / `#fcfcfc` | 表头、筛选区、选中页签 | 与白底几乎不可分，层次需配合边框；新代码只用 `--fill-1` |
| 悬停/按下 | `--hover` / `--active` | `#f0f0f0` / `#ebebeb` | 列表行、菜单项、幽灵按钮的悬停和按下 | — |
| 边框 | `--border` / `--border-hover` | `#efefef` / `#e0e0e0` | 卡片、输入框、分区边界；输入框悬停 | — |
| 分隔线 | `--divider` | `#f0f0f0` | 列表行之间、区块内部分隔 | 对象外轮廓用 `--border` |
| 焦点 | `--border-focus` / `--focus-ring` | `#c7d2fe` / `var(--brand)` | 输入框聚焦边框；键盘焦点轮廓 | 见「控件与交互状态」 |

### 截图资产来源描边

| 角色 | 令牌 | 当前值 | 用途 |
| --- | --- | --- | --- |
| 个人开发文字 | `--asset-personal-outline` | `#572ff7` | 智能体与团队列表、居中详情中的个人开发描边标签 |
| 个人开发描边 | `--asset-personal-outline-border` | `rgba(120, 88, 249, 0.28)` | 个人开发标签描边 |
| 企业自建描边 | `--asset-tenant-outline-border` | `rgba(8, 204, 80, 0.28)` | 企业自建标签描边 |

### 目标层次色（设计稿）

| 角色 | 令牌 | 当前值 | 用途 | 限制 |
| --- | --- | --- | --- | --- |
| 画布 | `--canvas-bg` | `#f7f7fa` | 内容区背景，承载白卡 | 卡片、弹窗、输入框保持 `--bg` 白色 |
| 侧栏 | `--nav-bg` / `--nav-active` | `#f1f1f6` / `#e3e3e7` | 侧栏背景、侧栏选中项 | 替代存量 `--sidebar-bg`，随侧栏改版迁移 |
| 分段底槽 | `--segment-track` | `#ededf0` | 分段页签底槽；选中项用 `--bg` | — |
| 标题 | `--text-title` | `#0f0f0f` | 页面标题、首页 Hero | 只用于标题，正文仍用 `--text` |
| 灰标签 | `--tag-bg` | `#f6f6f6` | 白卡上的灰色标签，文字用 `--text-secondary` | 画布上的标签改用 `--bg` |
| 遮罩 | `--overlay` | `rgba(0, 0, 0, 0.46)` | 弹窗遮罩 | 抽屉沿用 `--tb-backdrop` |

输入框边框设计稿为 `#ebebeb`，与 `--border` 视觉无差别，直接用 `--border`。

### 反馈色

| 角色 | 令牌 | 当前值 | 限制 |
| --- | --- | --- | --- |
| 成功 | `--success` / `--success-bg` | `#08a040` / `#e8faef` | 文字在浅底上对比 3.17 |
| 警告 | `--warning` / `--warning-bg` | `#c06010` / `#fff1e8` | 文字在浅底上对比 3.86 |
| 待处理 | `--pending` / `--pending-bg` | `#8a6400` / `#fdf5d9` | 黄色，只用于「未初始化」等等待用户首次处理的状态；文字在浅底上对比 4.93 |
| 危险 | `--danger` / `--danger-bg` | `#e04a3a` / `#fff1f0` | 文字在浅底上对比 3.66 |
| 待评审 | `--review-bg` / `--review-border` | `#fff7e8` / `#e8c88e` | 只用于评审态容器 |
| 任务待评审标签 | `--task-review-text` / `--task-review-bg` | `#ff7700` / `rgba(255, 119, 0, 0.08)` | 看板与任务详情的待评审标签，沿用看板视觉 |

反馈色的文字在浅底上都达不到 4.5:1，状态标签必须同时有文字或图标，并保持 12px 以上、字重 500 以上；不要只靠颜色区分状态。

### 状态语义色（6 档 + 8% 浅底，供 `.ui-tag` 使用）

| 角色 | 令牌 | 当前值 | 用途 |
| --- | --- | --- | --- |
| 进行中/信息 | `--status-processing` / `--status-processing-bg` | `#2970ff` / `rgba(41, 112, 255, 0.08)` | 进行中、信息态胶囊 |
| 待评审 | `--status-review` / `--status-review-bg` | `#ff7700` / `rgba(255, 119, 0, 0.08)` | 待评审胶囊（与 `--task-review-text` 同值） |
| 成功 | `--status-success` / `--status-success-bg` | `#078e3b` / `rgba(7, 142, 59, 0.08)` | 已完成、成功胶囊 |
| 警告 | `--status-warning` / `--status-warning-bg` | `#ff5522` / `rgba(255, 85, 34, 0.08)` | 警告、风险胶囊 |
| 错误/阻塞 | `--status-error` / `--status-error-bg` | `#f12234` / `rgba(241, 34, 52, 0.08)` | 失败、阻塞胶囊 |
| 中性 | `--status-neutral` / `--status-neutral-bg` | `rgba(0, 0, 0, 0.64)` / `rgba(0, 0, 0, 0.08)` | 默认/待开始胶囊 |

### 业务语义色

以下令牌有固定业务含义，只在对应场景使用：

- 任务状态底色：`--tb-running-bg`、`--tb-review-bg`、`--tb-done-bg`、`--tb-blocked-bg`、`--tb-backlog-bg`、`--tb-canceled-bg`，配合状态文字和图标。
- 资产来源标签：`--asset-source-{official,tenant,personal}-{text,bg}`，分别对应官方、租户、个人。
- 分类圆点：`--dot-blue`、`--dot-orange`、`--dot-green`、`--dot-purple`、`--dot-teal`、`--dot-rose`，只做小面积标记，不做文字色。
- 管理平台标签底色：`--blue-bg`、`--purple-bg`。
- 中性透明色：`--neutral-50` 到 `--neutral-900`，用于叠在非白底上的文字和图标。
- 遮罩：`--tb-backdrop`，弹窗和抽屉的背景遮罩。

需要新的业务色时，在 `tokens.css` 新增有明确用途的令牌并补进本节。

## 字体与排版

- 正文字体继承全站：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif`；组件里写 `font: inherit` 或不写，不重复声明字体栈。
- 首页 Hero 使用衬线字体 `"Songti SC", "Noto Serif SC", "Source Han Serif SC", STSong, serif`，仅此一处。
- 代码、类名、标识符使用 `Monaco, Menlo, monospace`；普通数字不用等宽字体，需要对齐的金额、编号、日期用 `font-variant-numeric: tabular-nums`。

### 字号刻度

以 [Lingee UI 官方组件](https://kingdee.github.io/lingee-ui/#/components/dialog) 的字体刻度和弹窗、按钮样式为依据。字号使用对应令牌（如 `--font-size-14`），避免半像素和 13px 等非标准值。

| 字号 | 用途 |
| --- | --- |
| `10px` | 小角标；需要连续阅读的辅助信息至少 12px |
| `12px` | 辅助说明、计数、表头、状态标签，常规行高 18px |
| `14px` | 正文、按钮、菜单、页签、导航、表单文字，常规行高 22px |
| `16px` | 卡片标题、分区标题，常规行高 24px |
| `18px` | 页面标题、弹窗标题；弹窗标题行高 28px、字重 500 |
| `20px` | 任务详情标题、数字指标 |
| `24px` / `28px` / `32px` / `36px` / `48px` / `72px` | 展示标题及大型指标，按实际层级使用 |
| `40px` | 首页衬线 Hero，保留用户指定截图的局部例外 |

`--tb-heading-size`、`--tb-body-size`、`--tb-small-size`、`--tb-caption-size` 分别引用 20、14、12、12px 字号；`--asset-card-title-size` 引用 16px。字号调整不改变图标、头像和控件容器尺寸；归档页面保留历史样式。

### 字重

`400` 正文、说明与标准按钮，`500` 弹窗标题、选中页签和强调文字，`600` 分区与卡片标题，`700` 用于数字指标和少量强调。层级优先靠字号和字重表达。弹窗与按钮以官方组件规格为准，首页 Hero 保留截图样式。

## 间距、圆角与层次

### 间距

| 令牌 | 当前值 | 用途 |
| --- | --- | --- |
| `--space-1` | `4px` | 图标与文字、紧密内边距 |
| `--space-2` | `8px` | 行内元素间距、常规小间距 |
| `--space-3` | `12px` | 工具栏/按钮组间距、中等内边距 |
| `--space-4` | `16px` | 卡片内边距、区块常规间距 |
| `--space-5` | `20px` | 弹窗内边距、卡片网格间距 |
| `--space-6` | `24px` | 页面标题区与视图栏左右内边距 |

新增间距优先用 `--space-1`..`--space-6`（4px 栅格）；`6px`、`10px` 仅限控件 `padding` 与行内紧凑 `gap`，区块 `margin` 严守 4px 栅格。

### 圆角刻度

| 令牌 | 当前值 | 用途 |
| --- | --- | --- |
| `--r-xs` | `4px` | 小标签、kbd、复选框、小图标按钮 |
| `--r-sm` | `6px` | 紧凑按钮、内嵌小块、页签 |
| `--r-md` / `--tb-radius` | `8px` / `8px` | 常规按钮、工具栏控件、输入框、导航项 |
| `--r-control` | `10px` | 控件芯片、搜索框 |
| `--r-lg` | `12px` | 品牌主按钮、列表容器、消息气泡 |
| `--r-xl` | `16px` | 菜单、Toast、执行阶段卡、存量弹窗 |
| `--r-panel` | `20px` | 分段控件外框、内容器 |
| `--r-card` | `24px` | 目标：卡片（拍板由 20px 统一升级为 24px） |
| `--r-modal` | `24px` | 目标：弹窗 |
| `--r-pill` / `--asset-pill-radius` | `999px` / `999px` | 胶囊控件、分段页签、状态标签 |

头像与圆点使用 `50%`。存量中的 `3`、`5`、`7`、`9`、`14px` 不再新增。

### 层级与阴影

| 层级 | 表达方式 | 用于 |
| --- | --- | --- |
| 0 画布 | `--canvas-bg` | 内容区背景 |
| 1 卡片 | 白底 + `--card-shadow`，无边框（目标）；白底 + `--border`（存量） | 卡片、面板、表格容器 |
| 1 轻浮起 | `--pill-shadow` | 胶囊控件、分段页签选中项、悬浮反馈 |
| 2 浮层 | `--menu-shadow` | 菜单、下拉、气泡卡片 |
| 3 弹窗 | `--modal-shadow` + `--overlay` 遮罩（抽屉用 `--tb-backdrop`） | 弹窗、抽屉 |

| 层级令牌 | 当前值 | 说明 |
| --- | --- | --- |
| `--z-sticky` | `20` | 页内吸顶、局部工具栏 |
| `--z-drawer` | `210` | 抽屉（高于存量任务抽屉 201） |
| `--z-modal` | `450` | 弹窗遮罩（高于老侧栏 50 与存量弹窗 100–400） |
| `--z-popover` | `500` | 全局下拉与 popover（高于 `--z-modal`） |
| `--z-toast` | `1500` | 顶部轻提示（低于全局登录/删除确认 10000–10001） |

白卡里的子卡片（如弹窗内的成员卡）用 `--border` 边框区分，不再叠阴影。禁止新造 `z-index >= 9000` 抢占全局确认层。

### 动效

交互过渡默认 `.15s`，范围 `.1s–.25s`，只过渡颜色、边框、背景、阴影、透明度和小幅位移。新增动画必须在 `prefers-reduced-motion: reduce` 下关闭或减弱。

## 页面布局

- 页面容器负责导航、布局和滚动；页面内容放在 `src/views/` 对应片段，弹窗放在 `src/modals/` 对应片段。
- 目标页面结构（设计稿）：画布上内容区居中，最大宽度约 `1160px`；顶部是 18px 页面标题，下一行左侧分段页签、右侧搜索框和主按钮；内容按“分区标题 + 卡片网格”组织，卡片间距 `20px`。
- 存量列表页复用 `.list-page-*` 标题区：标题与数量在左，搜索和主要操作在右；视图页签、筛选与内容区对齐。
- 一个操作区只突出一个主要动作，低频动作放进现有更多菜单。
- 详情页让对象标题、状态和主要操作易于定位；沿用已有分栏或页签，不增加重复导航。
- 先确认父容器的 `padding`、`gap`、宽度和滚动责任，避免双重缩进和双重滚动。
- 长名称、多成员、无数据、无结果和窄窗口要有换行、截断或局部滚动方案；Flex/Grid 子项按需设置 `min-width: 0`、`min-height: 0`。表格溢出由内容区承接。
- 断点：新增响应式规则只用 `900px`、`760px`、`600px` 三档（存量最常用的三个），优先收起次级导航和描述、压缩内容边距。

## 组件索引

### Lingee UI 45 组件 → 原型复用映射表

画任何新页面或新弹窗前，先按功能查下表选型，不要臆造未收录组件；完整 Props、状态与与 Ant Design 差异（如 Tooltip 用 `content`、Checkbox `onChange(checked)`、Button `variant` + `htmlType`、Dropdown/Popover 组合式 API）统一查 [`docs/design-system/lingee-ui/references/components/`](docs/design-system/lingee-ui/references/components/)。

| 分类 | Lingee UI 组件 | 原型实现方式 |
| --- | --- | --- |
| 基础 | `Button` | `.ui-btn`（`--sm` 28 / `--std` 32 / `--lg` 36px+12px、`--primary` / `--brand` / `--filled` / `--secondary` / `--text` / `--link` / `--danger` / `--round` / `--icon`） |
| 布局 | `Flex`、`Divider` | `.ui-row` / `.ui-between` / `.ui-stack` / `.ui-gap-1..6`；`.ui-divider`（`--vertical`） |
| 导航 | `Tabs`、`Dropdown`、`Breadcrumb`、`Sidebar` | `.ui-tabs`（segmented / `--rounded` / `--underline` / `--sm`）；菜单复用 `.ctxmenu` / `.dropdown`；面包屑按 `breadcrumb.md`；侧栏沿用 `parts/sidebar.css` |
| 数据录入 | `Input`、`Textarea`、`Form`、`Select`、`Checkbox`、`RadioGroup`、`Switch` | `.ui-input`（`--sm`/`--lg`/`--round`/`--error`）、`.ui-textarea` + `.ui-textarea__count`、`.ui-field`；下拉选择**必须**用 `.shared-select-host` + `initSelectDropdowns`；`.ui-checkbox`、`.ui-radio`、`.ui-switch`（`--sm`/`--lg`） |
| 数据录入（按需） | `Cascader`、`ColorPicker`、`DatePicker`、`RangePicker`、`TimePicker`、`Slider`、`Upload`、`PersonPicker`、`TreeSelect` | 原型无通用原语，按 `references/components/<name>.md` 的结构、高度与圆角在所属页面 CSS 用令牌实现；选人优先复用 `.niu-person-popup` |
| 数据展示 | `Tag`、`Avatar`、`Empty`、`Table`、`Progress`、`Steps`、`Skeleton` | `.ui-tag`（`--sm` 20 / `--md` 24 / `--lg` 32px、`--rounded`、`--line`/`--filled`/`--text`、6 档语义色）、`.ui-avatar`（`--xs`/`--sm`/`--lg`/`--xl`）、`.ui-empty`、`.ui-table-wrap` + `.ui-table`、`.ui-progress`、`.ui-steps`、`.ui-skeleton`；卡片容器用 `.ui-card`（`--bordered`） |
| 数据展示（按需） | `Carousel`、`EllipsisTooltip`、`Image`、`InfiniteScroll`、`Pagination`、`ScrollArea`、`Timeline`、`Tree` | 单行省略用 `.ui-ellipsis`（截断悬停提示参考 `ellipsis-tooltip.md`）；其余按 `references/components/<name>.md` 在所属页面实现 |
| 反馈 | `Alert`、`Dialog`、`toast`、`Drawer`、`Popover`、`Tooltip`、`Spin` | `.ui-alert`（`--info`/`--success`/`--warning`/`--error`）；`.ui-dialog`（`--xs` 460 / `--sm` 640 / 默认 720 / `--lg` 800 / `--xl` 960）；全局提示用 `toast()`；抽屉/气泡/提示/加载按对应 `.md` 与 `tokens.css` 实现 |

> **图标**：1009 个 `lingee-icon` 名称与中文语义查 [`docs/design-system/lingee-ui/references/icons.md`](docs/design-system/lingee-ui/references/icons.md)，原型内以 `currentColor` 内联 SVG 使用（存量目录 `src/assets/icons/README.md`）。**禁止**凭猜测写图标名或混入 emoji 代替操作图标。

### 目标规格（设计稿）

新页面和改版页面按下表实现，并在第一次实现时把类名登记到「现行实现」表。尺寸为截图测量值。

| 组件 | 规格 |
| --- | --- |
| 页面标题 | 18px / 600，`--text-title` |
| 分段页签 | 底槽 `--segment-track`，高 `--control-h-sm`（32px），胶囊圆角，内边距约 4px；选中项白底（`--bg`）+ `--pill-shadow`，文字 14px，选中 600、未选 `--text-secondary` |
| 主按钮 | 品牌主按钮高 `--control-h`（36px），圆角 `--r-lg`（12px），`--brand` 底白字 14px；常规操作按钮圆角 `--r-md`（8px） |
| 次按钮 | 弹窗底部“取消”为无边框文字按钮，`--text`，与主按钮间距 `--space-3`（12px） |
| 搜索框 | 高 36px，圆角 `--r-control`（10px），白底，`--border` 边框，右侧 16px 搜索图标，占位符 `--text-soft` |
| 对象卡片 | 白底，`--r-card`（24px），`--card-shadow`，无边框，内边距 16px；头像 40px 圆形；标题 16px/600，描述 14px `--text-secondary` 两行截断；底部数字指标 20px + 12px 名称，三等分 |
| 新建卡片 | 与对象卡片同尺寸，白底，居中 `+` 图标和 14px 标题 |
| 灰标签 | `--tag-bg` 底，高约 20px，圆角 `--r-xs`（4px），12px `--text-secondary` |
| 选择芯片 | 高 36px，圆角 `--r-control`（10px），`--border` 边框，14px；选中为 `--brand` 边框 + `--brand` 文字 |
| 弹窗 | 宽 720px（可选 640/800/960），`--r-modal`（24px），`--modal-shadow`，`--overlay` 遮罩，`--z-modal`；标题 18px/600 + 右上关闭；主体滚动；底部右对齐“取消 + 主按钮” |
| 表单字段 | 标签 14px 在上，必填 `*` 用 `--danger`；单行输入框高 32px，多行带右下角字数统计；圆角 8px，`--border` 边框 |
| 下拉选择 | 白底，圆角 12px，`--menu-shadow`；顶部搜索框，分组之间用 `--divider` 分隔，项高约 36px，项前 20px 头像 |
| 首页输入框 | 白底大圆角输入区，下接灰色上下文栏（工作区、分支），下方一行胶囊快捷入口 |

### 现行实现

目前没有全站统一的按钮、输入框和标签组件，各作用域各有一套现行实现（仅按钮相关类名就有 105 个）。规则：

1. **在哪个作用域改，就用那个作用域的现行实现**，不跨作用域复制，也不新建第 N 种按钮类。
2. 作用域没有现行实现时，按下表“首选”实现，并在本节登记。
3. 表中标为“存量”的实现只维护，不扩散到新页面。

| 组件 | 作用域 | 现行实现 | 位置 | 要点 |
| --- | --- | --- | --- | --- |
| 共享最小原语（对齐 Lingee UI） | 新页面与改版页（首选） | `.ui-row` / `.ui-between` / `.ui-stack` / `.ui-ellipsis` / `.ui-btn` / `.ui-tag` / `.ui-dialog` / `.ui-field` / `.ui-input` / `.ui-textarea` / `.ui-switch` / `.ui-checkbox` / `.ui-radio` / `.ui-tabs` / `.ui-alert` / `.ui-card` / `.ui-divider` / `.ui-avatar` / `.ui-empty` / `.ui-progress` / `.ui-table` / `.ui-steps` / `.ui-skeleton` | `parts/shared-primitives.css` | 低权重单类、仅走 `tokens.css` 变量、4px 栅格、无 `!important`；支持 `prefers-reduced-motion` |
| 列表页标题区与视图页签 | 任务、项目等列表页（首选） | `.list-page-header` / `-heading` / `-count` / `-actions` / `-view-bar` / `-tab` | `parts/shared-list-page.css` | 标题 18px/600，页签 14px（`--font-size-14`）、圆角 6px，选中 `--fill-1` + `--border` |
| 按钮 | 协作空间弹窗（首选） | `.sync-modal__btn` + `--primary` / `--ghost` | `parts/collab/07-workbench-chat-dialogs.css` | 13px/500，圆角 9px（存量值）；`--amber`、`--purple`、`--start` 为个别场景变体，不扩散 |
| 按钮 | 列表行内操作（首选） | `.list-act-btn`，`.primary` / `.danger` | `parts/chat.css` | 高 28px，圆角 6px，13px |
| 按钮 | 任务页工具栏 | `.tk-btn-primary` / `.tk-btn-ghost` | `parts/tasks/01-shell-toolbar.css` | 13px，圆角 6px |
| 按钮 | 应用、智能体、技能列表主操作 | `.btn-new` | `parts/apps.css` | 高 34px，圆角 10px，13px/500 |
| 按钮 | 任务创建与智能模式 | `.niu-button` / `.niu-button-primary` | `parts/tasks/08-create-plan.css`、`parts/tasks/figma-task-detail-create.css` | 存量，含 650 字重与字面色值 |
| 按钮 | 管理平台 | `.mgr-btn` / `--primary` / `--ghost` | `parts/manager/01-shell-base.css` | 存量，12.5px |
| 按钮 | 旧版全局弹窗 | `.modal-btn` + `.confirm` / `.cancel` / `.danger` | `parts/modal-new-app.css` | 存量，含字面色值 |
| 弹窗容器 | 协作空间（首选） | `.sync-modal` | `parts/collab/07-workbench-chat-dialogs.css` | 宽 560px，圆角 16px，主体滚动 |
| 弹窗容器 | 全局旧版 | `.modal-overlay` / `.modal-box` / `.modal-head` | `parts/modal-attach.css` | 存量 |
| 右键菜单与下拉 | 全站 | `.ctxmenu` / `.dropdown` / `.ctx-item` | `parts/ctxmenu.css` | 菜单项高 32px，14px，图标 16px |
| 下拉选择 | 现行页面普通单选字段 | `initSelectDropdowns` / `initPageSelectDropdowns`、`.niu-select-trigger` / `.niu-person-popup` | `core/select-dropdown.js`、`parts/tasks/10-unified-controls.css`、`parts/tasks/figma-task-detail-create.css`；通用触发器在 `parts/shared-select.css`，项目分支触发器在 `parts/manager/11-detail-target.css` | 复用原生 select 数据与 change 事件；统一箭头、选中标记和键盘操作 |
| 场景模板 | 苍穹应用新会话 | `.nt-templates` / `.nt-capability-card` | `styles/pages/newtask.css` | 单列胶囊按钮，刷新按钮与首条建议同行靠右，窄屏移至上方，默认无选中项，选中为品牌浅底与描边 |
| 会话底部提问 | 开发会话 | `.ld-ask` / `.ld-ask-option` / `.ld-ask-custom` | `parts/collab/local-dev.css`、`features/composer/ask-question.js` | 白底、`--r-card`、`--card-shadow`；选项编号与品牌浅底标记选中项，主按钮用 `--brand`，自定义回答沿用输入框描边与焦点令牌 |
| Toast 提示 | 全站 | `.toast` | `parts/ctxmenu.css` | — |
| 设置页卡片与分段页签 | 协作开发「设置」 | `.ld-settings-tabs` / `.ld-settings-tab`、`.ld-space-card`、`.ld-git-card`、`.ld-space-btn` | `parts/collab/local-dev/settings-page.css` | 页签按目标规格；卡片圆角 12px、`--card-shadow`；行内按钮高 28px，主操作为 `--brand` 描边 |
| Git 账号卡片 | 协作开发「设置 › Git 账号」 | `.ld-acct-card`、`.ld-acct-header`、`.ld-acct-details` | `parts/collab/local-dev/git-accounts.css` | 采用两列白卡、12px 圆角与 `1px solid var(--border)` 描边，无阴影；上方账号、状态和主机，下方账号与登录方式；更多操作常显 |
| 空间与工作区基本设置 | 协作开发「设置」 | `.cv-basic-layout` / `.cv-basic-nav-item` / `.cv-basic-card` | `parts/collab/workspace-settings.css` | 左侧通用、仓库、成员分类，右侧表单；复用 `.ld-set-btn`，卡片用 `--r-card` |
| 本地开发弹窗表单 | 初始化空间、准备执行环境 | `.ld-form-field`、`.ld-select`、`.ld-dir-card`、`.ld-info-banner` | `parts/collab/local-dev/space-dialog.css` | 标签在上；只读字段 `--fill-1` 底；目录单选卡片选中为 `--brand` 边框 |
| 表格 | 协作空间设置与项目 | `.cfg-table-*` / `.cv-proj-*` | `parts/collab/15-shared-tables.css` | 作用域限定在 `#view-collab` |
| 输入框与表单字段 | 各页自有 | `.niu-field`、`.env-field`、`.tk-form-field`、`.mgr-pe-field` 等 | 各页面 CSS | 待统一，暂按作用域复用 |
| 状态与标签 | 各页自有 | `.chip`、`.tk-chip`、`.env-tag` 等 | 各页面 CSS | 待统一，颜色必须用反馈色或业务语义色令牌 |

页面改版到目标规格后，把对应行改为目标实现的类名，并把旧实现标为存量。

## 控件与交互状态

- 单选表达互斥选项，多选表达集合选择，开关表达即时启用/停用；对象较多时用可搜索选择器。
- 表单字段使用常显标签，placeholder 只作示例；必填、帮助和错误信息靠近字段；同一行控件高度、基线和间距一致。
- 控件至少处理默认、悬停（`--hover`）、键盘焦点、选中、禁用和适用的加载状态；列表和表单处理空态、无结果、失败和成功反馈。
- 键盘焦点用 `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }`，浅色控件内可用 `--border-focus`；去掉默认 outline 时必须提供替代焦点样式。
- 可操作元素用原生 `button`、`input`、`select` 语义；图标按钮必须有可访问名称和必要提示。
- 编辑弹窗分标题、主体和底部操作三区；长内容在主体滚动，主要操作保持可达，宽高不超出窗口；关闭、取消、Esc 和焦点返回沿用现有行为，保护未保存输入。
- 暂不可用的操作明确禁用原因；不为没有异步行为的控件虚构加载流程。

## 图标与素材

- 图标用内联 SVG、Lucide 风格线性图标：`stroke="currentColor"`、`fill="none"`，尺寸和线宽沿用同类控件（菜单与按钮内常用 14–16px）。
- 删除图标统一取 `src/assets/figma/task-list/trash.svg` 的 16px 图形；需要随状态变色时保留图形路径并用 `currentColor`，不要另画一套垃圾桶。移除筛选条件、标签等局部内容的“×”属于移除操作，不替换为删除对象图标。
- 图标参考 [`src/assets/icons/README.md`](src/assets/icons/README.md) 及其分类目录；不用 emoji 代替操作图标。
- 头像、业务图片和状态图片沿用现有数据字段与回退机制，不引入与工作台语气不符的装饰素材。

### 删除操作

- 更多菜单中的“删除”：图标 16px，图标和文字均用 `--danger`；悬停使用 `--danger-bg` 浅底，键盘焦点有可见轮廓；点击打开删除确认。
- 页面或详情中的普通删除按钮：透明底，图标用 `--text-secondary`、文字用 `--text`；悬停时图标和文字一起变为 `--danger`，背景用 `--danger-bg`；点击打开删除确认。
- 删除确认弹窗：明确写出对象及不可恢复或连带影响，“取消”是默认焦点；确认按钮用 `--danger` 实底、白字并保留可见焦点，用户确认后才执行。

禁用时保留文字和原因提示，点击只告知原因，不执行删除。删除成功与失败分别使用已有成功、错误反馈。具体对象的可删除条件由所属模块负责，不以视觉禁用代替权限校验。

## 可做与禁止

可做：

- 用令牌和本文件刻度实现新规则；缺少令牌时先在 `tokens.css` 新增有明确用途的变量。
- 新页面和改版页面按「目标规格」实现：灰画布、无边框白卡、分段页签、36px 控件。
- 在作用域内复用现行组件，并把新的首选实现登记到组件索引。
- 在本次改动范围内把字面色值顺手换成等值令牌。

禁止：

- 在同一页面里混用目标体系和存量体系（例如画布上同时出现带边框卡片和无边框白卡）。
- 以相邻存量代码为由新增字面色值、刻度外字号或圆角、`650` 字重或字面阴影。
- 用 `--text-soft` 承载需要阅读的信息，或只靠颜色表达状态。
- 引入整页渐变、厚重阴影、营销式 Hero（首页衬线标题除外）、暗色模式或设计稿以外的视觉体系。
- 用裸 `button`、`input` 等全局选择器影响其他页面，或靠叠加 `!important` 解决层叠问题。
- 调整 `src/styles/app.css` 的 `@import` 顺序。
- 修改归档页面和备份文件（见 `AGENTS.md`「废弃页面归档规则」）。

## 维护

- 稳定的视觉决策变化时，同一次改动里更新 `tokens.css` 和本文件；页面专属的临时规则留在页面 CSS 或需求文档中。
- `npm run check` 会比对本文件色值表与 `tokens.css`，并检查本文件引用的令牌是否存在。
- 组件索引在新增首选实现、统一某类组件或废弃存量实现时更新。

## 附录：页面截图校准例外

以下条目为各作用域根据历史 Figma 或用户截图留下的局部例外，**仅作用于对应页面，不作为全站新页面默认规格**；新页面请优先遵循顶部「新原型默认速查卡」与「标准骨架」。

### 新建主入口

`.lingee-create`（`parts/shared-create-button.css`）复刻 devtest 应用开发按钮：36px 高、12px 圆角、14px / 500、10px 实心加号、4px 图文间距、无阴影；文案为「新建」。图标尺寸与圆角按用户指定参考覆盖原目标按钮规格；保留既有下拉入口。

### 顶部轻提示

自动阶段完成并启动下一阶段的提示显示 3 秒，作为多阶段流转信息的时长例外；继续支持悬停暂停和手动关闭。

`.toast` 使用语义浅色背景：成功 `--success-bg`、警告 `--warning-bg`、错误 `--danger-bg`，正文保留 `--text`，图标使用对应状态色。普通 / 成功显示 3 秒，警告 5 秒，错误 6 秒；长文按长度延长至最多 8 秒。悬停或键盘聚焦时暂停计时，支持关闭按钮，长文自动换行。

### 任务列表 Figma 样板

协作开发任务页按 Figma 节点 `232:36534`：`.tk-list-card` 为 142px 最小高、16px 内边距与行间距、24px 圆角，内容最大宽 1160px；文字导航为 18px / 500，状态页签底槽高 40px、选项高 32px；工具栏按钮采用该节点的 32px 高与 8px 圆角，作为本页面对默认 36px 按钮规格的局部例外。样式归属 `parts/tasks/figma-task-list.css`，SVG 使用 `assets/figma/task-list/` 的原始素材，说明文字仍采用可读的 `--text-secondary`。

### 任务详情与新建任务 Figma 样板

最新版任务详情参考 `243:40290`，默认宽 640px，正文 20px 内边距，执行概览和操作记录为 20px 圆角容器，执行阶段为 16px 圆角卡片。新建任务参考 `265:59803`、`265:59804`，弹窗 720×640px、24px 圆角、20px 内边距，表单控件 40px 高、12px 圆角，步骤圆点 32px；以上是本作用域的设计稿规格例外，窄窗口随视口缩放。实现位于 `parts/tasks/figma-task-detail-create.css`，不覆盖保存的历史详情版本。

### 任务看板 Figma 样板

协作开发当前任务看板参考 `284:73937`：分栏 24px 圆角、10px 内边距，栏间距 16px，卡片 20px 圆角、16px 内边距，标题 16px / 500，描述 14px / 22px，底部阶段头像 24px，操作按钮 28px 高、8px 圆角。以上为该页面设计稿规格例外，状态分组按待我处理、执行中、已完成排列，待开始并入待我处理，拖拽契约保持；样式位于 `parts/tasks/figma-task-board.css`。

协作开发的任务、开发智能体、开发智能体团队和设置共用顶部纯文字导航：无底槽，项高 36px、间距 12px，18px / 500 文字，未选 `--text-secondary`、选中 `--text-title`，不加底色和阴影；设置为第四个页签。导航最大宽 1160px，隐藏重复的协作开发标题。共享规则归属 `parts/collab/11-shared-navigation.css`。侧栏「技能·智能体·连接器」菜单的四页签导航（`.asset-hub-nav`，`styles/pages/asset-hub.css`）保留文字导航样式，挂在技能页、协作开发容器与连接器页顶部。

### 侧栏 Figma 样板

页签、菜单和项目会话区参考 `482:47650`：侧栏用 `--nav-bg`，页签与菜单、会话均为 32px 高，文字 14px / 22px、默认 400、选中 500；项目标题 12px / 18px。页签胶囊圆角，菜单与会话使用 20px 圆角（侧栏截图局部例外，区别于通用导航项 8px `--r-md`），选中使用 `--neutral-100`。正文用 `--neutral-700`，项目名用 `--text-muted`，分组与辅助说明用可读的 `--text-secondary`，作为设计稿弱文字颜色的可读性映射；选中页签白底与 `--pill-shadow` 映射设计稿半透明白底和轻阴影。会话前状态圆点保留现有样式与行为。规则归属 `parts/sidebar.css`，管理侧栏对应内容使用同一规格。

### 开发菜单内容区对齐

技能开发、智能体开发、应用开发的列表内容与协作开发采用同一水平边界：最大内容宽度 1160px，居中，窄窗口左右各保留 16px。页头、工具栏和列表沿同一边界对齐；会话与专属编辑器保留自身布局。规则归属 `parts/apps.css`，协作开发沿用现有页面样式。

任务看板 `284:73937` 文本颜色按视觉稿：标题 `--neutral-900`（94% 黑），编号／项目 `--neutral-500`（46% 黑），阶段与分组文字 `--neutral-600`（64% 黑），普通按钮 `--neutral-700`（82% 黑）。状态标签使用本作用域令牌 processing #2970ff、review #ff7700、blocked #f12234，背景分别为对应设计色 8% 透明度（蓝色背景基色 #4d89ff）；该看板编号文字按用户视觉稿要求保留 46% 黑，作为通用可读性映射的局部例外。

### 智能体与智能体团队 Figma 样板

列表参考智能体 `662:118500`、团队 `651:104056`：1160px 内容区、三列网格、20px 间距，卡片使用 24px 圆角、16px 内边距、40px 圆形头像和 16px 标题；来源、版本和数量在标题下方，描述与标签向右缩进 48px，与标题对齐。“个人开发”和“我添加的”分组沿用同一网格。卡片按内容撑高，最小 152px，作为现有固定高度卡片的局部例外；分区标题 16px、32px 最小高；来源标签使用对应来源令牌描边，个人开发在本作用域使用紫色描边令牌。详情参考团队 `651:109954` 的 720×640px、24px 圆角和 20px 内边距，使用分段页签；这些规则仅用于居中详情，不作用于对话编辑侧栏。列表规则位于 `parts/collab/09-experts-library.css`，详情规则位于 `parts/expert-extra.css`。

智能体详情知识区按用户提供的截图校准：标题固定为“智能体详情”，页签底槽 40px、选项 32px，4px 内边距与间距、选项横向 16px 内边距，清除旧页签的 20px 右外边距与下划线。知识工具栏高 28px、与下方间隔 16px；目录与文件共用 20px 圆角外框，左栏 192px，右栏弹性宽度，内容高 368px 并随可用高度收缩；这些为详情作用域的局部规格，样式归属 `parts/expert-knowledge.css`。

### 用户截图中的资产详情与客户端提示

智能体与团队的居中详情采用 720×640px、24px 圆角、20px 内边距和 76px 标题区；概览顶部是头像、名称、来源与操作，说明使用浅灰容器。个人资产增加审核状态；团队概览合并触发词与双列成员卡片，只保留概览和开发流程两项页签。技能页是双列、16px 间距、24px 圆角的白色描边卡片，图标为技能名首字。开发流程的 AI 执行标签和阶段标题同行，成员为灰色胶囊。弹窗与技能卡片的描边按本截图保留，作为通用无边框卡片的局部例外。

升级与信息提示宽 460px，提交审核宽 640px、最小高 370px；统一 24px 圆角、20px 内边距，升级版本分成左右两块，依赖成员在浅色区域列出。新会话智能体选择器宽 220px、行高 32px、头像 20px；规则位于 `expert-extra.css` 与 `platform-expert.css`，不套用到管理端其它弹窗。

看板状态列底色按用户提供的任务视觉稿映射为 `--neutral-50`，叠加在 `--canvas-bg` 上形成浅灰色，任务卡片保持 `--bg` 白色；有任务与空列使用相同底色。

### 新会话首页截图校准

最新用户截图优先于旧版侧栏参考：品牌与待办、消息通知、收起工具同一行，顶部行高 48px。新会话输入区和工作区托盘最大宽 720px，标题 40px 衬线、左对齐；输入区最小高 120px，24px 圆角，托盘接在输入区下方，使用品牌浅底。快捷入口高 36px、8px 间距。主区域距顶部按视口高度约 23% 排列，窄屏减少上方留白；规则限定于 `styles/pages/newtask.css`，不影响对话页。

### 管理首页与新建空间 UAT 校准

管理空间首页内容最大宽 1160px（外层含左右 24px 内边距共 1208px），三列白卡、20px 间距、24px 圆角、16px 内边距，标题 16px / 500、描述 14px / 22px。小灵启用引导使用原有 UAT 头像，100px 头像、20px 标题、560px 能力区和 300px 启用按钮。新建空间为 720×720px 上限、24px 圆角、20px 横向内边距，40px 表单控件、32px 模板选项；短屏限制为视口减 32px、主体滚动，作为当前管理空间作用域的截图规格例外。样式归属 `parts/manager/14-space.css`。

空间详情的研发任务表格按线上使用无外框、白色表头和横向分隔线，任务名占主要宽度；底部输入区宽度上限 560px，在内容区底部独立占位，宽屏任务列表在上方剩余高度内滚动，任务行不得延伸到输入区背后，窄屏沿文档流排列。状态、任务数量与处理人沿用实际原型数据。

知识库子页面按用户提供的真实页面截图采用品牌色描边页签、带描边提示条和 24px 圆角描边白卡，作为该页面对通用分段底槽与无边框卡片的局部例外；操作按钮带前置图标，文件夹筛选与搜索框左右排列，均为 36px 高，空态保留表头。规则仅限 `14-space.css` 中的 `.mgr-knowledge-page`。

协作开发的空间切换器位于页签上方左侧，沿用旧版空间标题：36px 高、18px / 600 文字、无底色与描边，空间名称旁放下拉箭头；下方为药丸式分段页签，下拉面板左对齐展开。布局归属 `parts/collab/workspace-settings.css`。

协作开发设置页列表容器参考人员表格边框：浅灰细描边（`--border`）、12px 圆角，无浮起阴影；沿用原有左右布局、表单结构和内容间距。
