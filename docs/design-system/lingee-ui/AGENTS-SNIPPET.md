# lingee-ui 组件与 Token 速查

> **本文件由 `packages/lingee-ui/scripts/gen-skill.mjs` 自动生成，禁止手工编辑。**
> 供根 `AGENTS.md` 引用，避免手写清单随组件库迭代脱节。
> 组件库 `0.0.31` ｜ 图标库 `1.0.26`

## 可用组件（45）

| 组件 | 名称 | 说明 |
|------|------|------|
| `Alert` | 消息通知 | 消息提示组件，用于页面中展示重要的提示信息。 |
| `Avatar`、`AvatarGroup` | 头像 | 头像组件，用于展示用户头像或图标，支持图片、文字、默认图标三种形态。 |
| `Breadcrumb` | 面包屑 | 显示当前页面在系统层级结构中的位置，并提供返回之前层级的导航。 |
| `Button` | 按钮 | 用于触发一个操作，是用户与系统交互的基础元素。 |
| `Carousel`、`CarouselItem` | 轮播容器 | 水平轮播容器，用于在一屏内循环展示一组内容，支持自动播放、拖拽切换与圆点指示器。 |
| `Cascader` | 级联选择 | 逐级展开的多列菜单，用于选择省市区等层级路径。 |
| `Checkbox`、`CheckboxGroup` | 多选框 | 在一组选项中进行多项选择。 |
| `ColorPicker` | 颜色选择器 | 用于选择颜色值的交互组件。 |
| `DatePicker` | 日期选择器 | 用于选择日期的输入组件。 |
| `Dialog` +5 个子组件 | 弹出窗 | 模态对话框，用于需要用户确认或填写信息的场景。支持声明式和命令式两种调用方式。 |
| `Divider` | 分割线 | 用于分隔内容区块，使页面结构更清晰。 |
| `Drawer` | 抽屉 | 从屏幕边缘滑出的浮层面板，用于承载表单或详情内容。 |
| `Dropdown` +14 个子组件 | 下拉菜单 | 从指定方向弹出的操作菜单列表，支持图标、分组、危险操作、子菜单等。 |
| `EllipsisTooltip` | 省略提示 | 单行省略文本，仅在真正被截断时才悬停显示完整内容。 |
| `Empty`、`EmptyCard` | 空状态 | 当目标区域无数据时展示的空状态占位图，引导用户进行下一步操作。 |
| `Flex` | 弹性布局 | 弹性布局容器，用于快速搭建横向/纵向排列，避免为简单布局单独写样式文件。 |
| `Form` | 表单 | 数据录入和校验组件，支持垂直、水平、行内布局。 |
| `Image` | 图片预览 | 图片展示组件，支持点击放大预览、旋转、缩放等操作。 |
| `InfiniteScroll` | 无限滚动 | 列表滚动到底部自动加载下一页，内置并发去重、首屏续拉与失败熔断 |
| `Input` | 输入框 | 用于接收用户的文本输入。 |
| `Pagination` | 分页 | 当数据量较大时，使用分页拆分数据，方便用户快速定位。 |
| `PersonPicker` +5 个子组件 | 选人 | 组织人员选择器，支持组织层级下钻、远程搜索与已选汇总，数据由消费方注入。 |
| `Popover` +5 个子组件 | 气泡弹出层 | 点击/悬停在元素上时弹出气泡式浮层，用于承载更多内容。 |
| `Progress` | 进度条 | 展示操作的当前进度，支持线性和环形两种形态。 |
| `RadioGroup`、`RadioItem` | 单选 | 单选框组件，用于在一组互斥选项中选择一个。 |
| `RangePicker` | 日期范围选择器 | 用于选择日期范围的输入组件。 |
| `ScrollArea`、`ScrollBar` | 自定义滚动区域 | 自定义样式的滚动容器组件，提供美观的滚动条体验。 |
| `Select` | 选择器 | 下拉选择器，支持单选、多选、搜索和远程加载。 |
| `Sidebar` +31 个子组件 | 侧边栏 | 侧边栏复合组件，提供根容器、页签、导航项、分组、列表项、占位项与底栏，通过 Sidebar.xxx 组合使用。 |
| `Skeleton` | 骨架屏 | 在数据加载完成前通过占位图形展示页面结构，降低用户等待焦虑。 |
| `Slider` | 数值滑块 | 滑动输入器，用于在数值区间内进行选择。 |
| `Spin` | 加载中 | 用于页面和区域的加载中状态指示器。 |
| `Steps` | 步骤条 | 引导用户按照流程完成任务的导航条。 |
| `Switch` | 开关 | 用于在两个互斥状态之间切换，如启用/禁用。 |
| `Table` | 表格 | 用于展示行列数据的表格组件，支持排序、行选择、加载态等。 |
| `Tabs` | 页签 | 选项卡切换组件，支持多种风格变体和尺寸。 |
| `Tag` | 标签 | 用于标记和分类的小型标签元素。 |
| `Textarea` | 多行文本框 | 多行纯文本编辑控件，支持字数统计和自动高度。 |
| `TimePicker` | 时间选择器 | 用于选择时间的输入组件。 |
| `Timeline`、`TimelineCard` | 时间轴 | 纵向展示按时间或流程先后排列的一组节点，可配合卡片承载节点详情。 |
| `toast` | 全局提示 | 命令式全局提示组件，用于操作反馈。 |
| `Tooltip` | 文字提示 | 鼠标悬停时显示的简短提示信息。 |
| `Tree` | 树形控件 | 用于展示层级结构数据，支持勾选、拖拽排序、异步加载与虚拟滚动。 |
| `TreeSelect` | 树选择 | 下拉面板中以树形结构选择单个节点。 |
| `Upload` | 上传 | 文件上传组件，支持点击和拖拽上传。 |

**清单里没有的组件本库就是没有**，不要臆造组件名。各组件完整 Props 见 `packages/lingee-ui/packages/{目录名}/README.mdx`，或 `skill/references/components/{目录名}.md`。

## 与 antd 的 API 差异

| 场景 | 正确写法 | 错误写法 |
|------|---------|---------|
| Tooltip 内容 | `content` | ~~`title`~~ |
| Tooltip 延迟 | `delayDuration`（毫秒） | ~~`mouseEnterDelay`~~ |
| Checkbox 回调 | `onChange={(checked: boolean) => {}}` | ~~`e.target.checked`~~ |
| Button 原生 type | `htmlType` | ~~`type`~~ |
| Button 视觉变体 | `variant` | ~~`type`~~ |
| Dropdown / Popover | 组合式子组件 API | ~~`overlay` prop~~ |

## 语义 Token 全量速查

按 CSS 属性选前缀：`color`/`fill`/`stroke` → `fg`，`background` → `bg`，`border-color`/`outline` → `border`。

各主题变量名相同，`data-theme="dark"` / `data-theme="warm"` 自动切换。色值列供**反查**（设计稿色值找 Token）与**比对**（少数 Token 亮暗语义不对称）使用，**不要把色值直接写进业务代码**。表里查不到所需颜色时可写硬编码（加注释标明来源），但**任何情况都不得引用 primitives**。

### ⚠️ 已废弃的错拼 Token

早期从设计源文件带入的拼写错误，现已提供正确拼写。错拼名仅作兼容别名保留（与正确名同值），**后续版本会移除**，新代码一律用左列：

| 正确拼写（用这个） | 已废弃 |
|-------------------|--------|
| `--lg-g-fg-color-black-faint` | ~~`--lg-g-fg-color-black-aint`~~ |
| `--lg-g-fg-color-indigo-default` | ~~`--lg-g-fg-color-indigo-defauit`~~ |
| `--lg-g-fg-color-lime-default` | ~~`--lg-g-fg-color-lime-defauit`~~ |
| `--lg-g-fg-color-violet-default` | ~~`--lg-g-fg-color-violet-defauit`~~ |
| `--lg-g-bg-color-emerald-translucent-soft` | ~~`--lg-g-bg-color-emeraid-translucent-soft`~~ |

### 暖棕主题（2）

`data-theme="warm"` 是亮色的浅底变体，只有下列 Token 与亮色取值不同，其余同亮色：

| Token | 亮色 | 暖棕 |
|-------|------|------|
| `--lg-g-bg-color-page-default` | `#F7F7FA` | `#F5F5F2` |
| `--lg-g-bg-color-navigation` | `#F1F1F6` | `#F0EFEB` |

#### 前景色 fg（61）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `--lg-g-fg-color-white-heavy` | `#FFFFFF` | `#FFFFFF` |
| `--lg-g-fg-color-white-dark` | `#FFFFFF` | `rgba(255, 255, 255, 0.28)` |
| `--lg-g-fg-color-black-moderate` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `--lg-g-fg-color-black-faint` | `rgba(0, 0, 0, 0.28)` | `rgba(255, 255, 255, 0.28)` |
| `--lg-g-fg-color-black-default` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `--lg-g-fg-color-black-muted` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `--lg-g-fg-color-black-strong` | `rgba(0, 0, 0, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `--lg-g-fg-color-black-intense` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `--lg-g-fg-color-primary-muted` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `--lg-g-fg-color-primary-low` | `#6D80FF` | `#6D80FF` |
| `--lg-g-fg-color-primary-default` | `#495DFF` | `#495DFF` |
| `--lg-g-fg-color-primary-emphasis` | `#3B47F2` | `#3B47F2` |
| `--lg-g-fg-color-warning-default` | `#FF7700` | `#FF7700` |
| `--lg-g-fg-color-danger-muted` | `#FF9EA6` | `rgba(255, 41, 59, 0.28)` |
| `--lg-g-fg-color-danger-low` | `#FF293B` | `#FF293B` |
| `--lg-g-fg-color-danger-default` | `#F12234` | `#F12234` |
| `--lg-g-fg-color-danger-emphasis` | `#DA0B20` | `#DA0B20` |
| `--lg-g-fg-color-success-default` | `#04B545` | `#04B545` |
| `--lg-g-fg-color-success-emphasis` | `#078E3B` | `#078E3B` |
| `--lg-g-fg-color-blue-muted` | `#A4C5FF` | `rgba(77, 137, 255, 0.28)` |
| `--lg-g-fg-color-blue-low` | `#4D89FF` | `#4D89FF` |
| `--lg-g-fg-color-blue-default` | `#2970FF` | `#2970FF` |
| `--lg-g-fg-color-blue-emphasis` | `#155BE8` | `#155BE8` |
| `--lg-g-fg-color-amber-default` | `#E28800` | `#E28800` |
| `--lg-g-fg-color-teal-default` | `#00BFB8` | `#00BFB8` |
| `--lg-g-fg-color-purple-default` | `#7F2AF3` | `#7F2AF3` |
| `--lg-g-fg-color-indigo-default` | `#4343F5` | `#4343F5` |
| `--lg-g-fg-color-yellow-default` | `#D1A600` | `#D1A600` |
| `--lg-g-fg-color-cyan-default` | `#0083D4` | `#0083D4` |
| `--lg-g-fg-color-pink-default` | `#ED1165` | `#ED1165` |
| `--lg-g-fg-color-fuchsia-default` | `#ED1DB9` | `#ED1DB9` |
| `--lg-g-fg-color-emerald-default` | `#009D72` | `#009D72` |
| `--lg-g-fg-color-lime-default` | `#5FBA04` | `#5FBA04` |
| `--lg-g-fg-color-violet-default` | `#572FF7` | `#572FF7` |
| `--lg-g-fg-color-warning-low` | `#FF8D42` | `#FF8D42` |
| `--lg-g-fg-color-success-low` | `#08CC50` | `#08CC50` |
| `--lg-g-fg-color-amber-low` | `#FFB200` | `#FFB200` |
| `--lg-g-fg-color-teal-low` | `#00E5E5` | `#00E5E5` |
| `--lg-g-fg-color-purple-low` | `#8F40FF` | `#8F40FF` |
| `--lg-g-fg-color-indigo-low` | `#5155F6` | `#5155F6` |
| `--lg-g-fg-color-yellow-low` | `#FFE500` | `#FFE500` |
| `--lg-g-fg-color-cyan-low` | `#00A3F4` | `#00A3F4` |
| `--lg-g-fg-color-pink-low` | `#FF246D` | `#FF246D` |
| `--lg-g-fg-color-fuchsia-low` | `#F858D0` | `#F858D0` |
| `--lg-g-fg-color-emerald-low` | `#08C787` | `#08C787` |
| `--lg-g-fg-color-lime-low` | `#74D70B` | `#74D70B` |
| `--lg-g-fg-color-violet-low` | `#7858F9` | `#7858F9` |
| `--lg-g-fg-color-black-title` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.46)` |
| `--lg-g-fg-color-black-blue-moderate` | `rgba(0, 29, 65, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `--lg-g-fg-color-black-blue-faint` | `rgba(0, 29, 65, 0.28)` | `rgba(255, 255, 255, 0.28)` |
| `--lg-g-fg-color-black-blue-default` | `rgba(0, 29, 65, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `--lg-g-fg-color-black-blue-muted` | `rgba(0, 29, 65, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `--lg-g-fg-color-black-blue-strong` | `rgba(0, 29, 65, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `--lg-g-fg-color-black-blue-intense` | `rgba(0, 29, 65, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `--lg-g-fg-color-white-moderate` | `rgba(255, 255, 255, 0.18)` | `rgba(0, 0, 0, 0.18)` |
| `--lg-g-fg-color-white-faint` | `rgba(255, 255, 255, 0.28)` | `rgba(0, 0, 0, 0.28)` |
| `--lg-g-fg-color-white-default` | `rgba(255, 255, 255, 0.46)` | `rgba(0, 0, 0, 0.46)` |
| `--lg-g-fg-color-white-muted` | `rgba(255, 255, 255, 0.64)` | `rgba(0, 0, 0, 0.64)` |
| `--lg-g-fg-color-white-title` | `rgba(255, 255, 255, 0.64)` | `rgba(0, 0, 0, 0.46)` |
| `--lg-g-fg-color-white-strong` | `rgba(255, 255, 255, 0.82)` | `rgba(0, 0, 0, 0.82)` |
| `--lg-g-fg-color-white-intense` | `rgba(255, 255, 255, 0.94)` | `rgba(0, 0, 0, 0.94)` |

#### 背景色 bg（108）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `--lg-g-bg-color-white-emphasis` | `rgba(255, 255, 255, 0.64)` | `rgba(255, 255, 255, 0.04)` |
| `--lg-g-bg-color-white-heavy` | `#FFFFFF` | `#232426` |
| `--lg-g-bg-color-white-translucent-heavy` | `#FFFFFF` | `rgba(255, 255, 255, 0.12)` |
| `--lg-g-bg-color-white-translucent-strong` | `rgba(255, 255, 255, 0.82)` | `rgba(35, 36, 38, 0.82)` |
| `--lg-g-bg-color-white-translucent-ghost` | `rgba(255, 255, 255, 0)` | `rgba(35, 36, 38, 0)` |
| `--lg-g-bg-color-black-ghost` | `rgba(0, 0, 0, 0)` | `rgba(255, 255, 255, 0)` |
| `--lg-g-bg-color-black-hint` | `rgba(0, 0, 0, 0.02)` | `rgba(255, 255, 255, 0.03)` |
| `--lg-g-bg-color-black-faint` | `rgba(0, 0, 0, 0.03)` | `rgba(255, 255, 255, 0.03)` |
| `--lg-g-bg-color-black-dim` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.06)` |
| `--lg-g-bg-color-black-subtle` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.08)` |
| `--lg-g-bg-color-black-soft` | `rgba(0, 0, 0, 0.08)` | `rgba(255, 255, 255, 0.12)` |
| `--lg-g-bg-color-black-muted` | `rgba(0, 0, 0, 0.12)` | `rgba(255, 255, 255, 0.12)` |
| `--lg-g-bg-color-black-moderate` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `--lg-g-bg-color-black-default` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `--lg-g-bg-color-black-emphasis` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `--lg-g-bg-color-black-strong` | `rgba(0, 0, 0, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `--lg-g-bg-color-black-intense` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `--lg-g-bg-color-primary-translucent-faint` | `rgba(109, 128, 255, 0.03)` | `rgba(109, 128, 255, 0.03)` |
| `--lg-g-bg-color-primary-translucent-subtle` | `rgba(109, 128, 255, 0.06)` | `rgba(255, 255, 255, 0.06)` |
| `--lg-g-bg-color-primary-translucent-soft` | `rgba(109, 128, 255, 0.08)` | `rgba(109, 128, 255, 0.12)` |
| `--lg-g-bg-color-primary-translucent-muted` | `rgba(109, 128, 255, 0.12)` | `rgba(109, 128, 255, 0.12)` |
| `--lg-g-bg-color-primary-muted` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `--lg-g-bg-color-primary-low` | `#6D80FF` | `#2F37C7` |
| `--lg-g-bg-color-primary-default` | `#495DFF` | `#3B47F2` |
| `--lg-g-bg-color-primary-emphasis` | `#3B47F2` | `#3B47F2` |
| `--lg-g-bg-color-warning-translucent-ghost` | `rgba(255, 119, 0, 0)` | `rgba(255, 119, 0, 0.03)` |
| `--lg-g-bg-color-warning-translucent-faint` | `rgba(255, 119, 0, 0.03)` | `rgba(255, 119, 0, 0.08)` |
| `--lg-g-bg-color-warning-translucent-subtle` | `rgba(255, 119, 0, 0.06)` | `rgba(255, 119, 0, 0.08)` |
| `--lg-g-bg-color-warning-translucent-soft` | `rgba(255, 119, 0, 0.08)` | `rgba(255, 119, 0, 0.12)` |
| `--lg-g-bg-color-warning-translucent-muted` | `rgba(255, 119, 0, 0.12)` | `rgba(255, 119, 0, 0.12)` |
| `--lg-g-bg-color-warning-ghost` | `#FFF7F0` | `#FFF7F0` |
| `--lg-g-bg-color-warning-faint` | `#FFF5EC` | `#FFF5EC` |
| `--lg-g-bg-color-warning-default` | `#FF7700` | `#DD6301` |
| `--lg-g-bg-color-danger-translucent-ghost` | `rgba(255, 41, 59, 0)` | `rgba(255, 41, 59, 0.03)` |
| `--lg-g-bg-color-danger-translucent-faint` | `rgba(255, 41, 59, 0.03)` | `rgba(255, 41, 59, 0.08)` |
| `--lg-g-bg-color-danger-translucent-subtle` | `rgba(255, 41, 59, 0.06)` | `rgba(255, 41, 59, 0.08)` |
| `--lg-g-bg-color-danger-translucent-soft` | `rgba(255, 41, 59, 0.08)` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-bg-color-danger-translucent-muted` | `rgba(255, 41, 59, 0.12)` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-bg-color-danger-ghost` | `#FFF5F5` | `#FFF5F5` |
| `--lg-g-bg-color-danger-faint` | `#FFF0F1` | `rgba(255, 41, 59, 0.08)` |
| `--lg-g-bg-color-danger-faint-dark` | `#FFF0F1` | `#FFF0F1` |
| `--lg-g-bg-color-danger-muted` | `#FF9EA6` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-bg-color-danger-low` | `#FF293B` | `#FF293B` |
| `--lg-g-bg-color-danger-default` | `#F12234` | `#DA0B20` |
| `--lg-g-bg-color-danger-emphasis` | `#DA0B20` | `#DA0B20` |
| `--lg-g-bg-color-success-translucent-transparent` | `rgba(8, 204, 80, 0)` | `rgba(8, 204, 80, 0.03)` |
| `--lg-g-bg-color-success-translucent-faint` | `rgba(8, 204, 80, 0.03)` | `rgba(8, 204, 80, 0.08)` |
| `--lg-g-bg-color-success-translucent-soft` | `rgba(8, 204, 80, 0.08)` | `rgba(8, 204, 80, 0.08)` |
| `--lg-g-bg-color-success-ghost` | `#F7FFF8` | `#F7FFF8` |
| `--lg-g-bg-color-success-faint` | `#EEFFF0` | `rgba(8, 204, 80, 0.03)` |
| `--lg-g-bg-color-success-faint-dark` | `#EEFFF0` | `#222428` |
| `--lg-g-bg-color-success-default` | `#04B545` | `#04B545` |
| `--lg-g-bg-color-blue-translucent-transparent` | `rgba(77, 137, 255, 0)` | `rgba(77, 137, 255, 0.03)` |
| `--lg-g-bg-color-blue-translucent-faint` | `rgba(77, 137, 255, 0.03)` | `rgba(77, 137, 255, 0.12)` |
| `--lg-g-bg-color-blue-translucent-soft` | `rgba(77, 137, 255, 0.08)` | `rgba(77, 137, 255, 0.08)` |
| `--lg-g-bg-color-blue-ghost` | `#F7FBFF` | `#F7FBFF` |
| `--lg-g-bg-color-blue-faint` | `#F2F7FF` | `rgba(77, 137, 255, 0.12)` |
| `--lg-g-bg-color-blue-faint-dark` | `#F2F7FF` | `#222428` |
| `--lg-g-bg-color-blue-default` | `#2970FF` | `#155BE8` |
| `--lg-g-bg-color-amber-translucent-subtle` | `rgba(255, 178, 0, 0.06)` | `rgba(255, 178, 0, 0.06)` |
| `--lg-g-bg-color-amber-translucent-soft` | `rgba(255, 178, 0, 0.08)` | `rgba(255, 178, 0, 0.08)` |
| `--lg-g-bg-color-amber-translucent-muted` | `rgba(255, 178, 0, 0.12)` | `rgba(255, 178, 0, 0.12)` |
| `--lg-g-bg-color-amber-faint` | `#FFFDEA` | `rgba(255, 178, 0, 0.08)` |
| `--lg-g-bg-color-amber-faint-dark` | `#FFFDEA` | `#282520` |
| `--lg-g-bg-color-amber-default` | `#E28800` | `#E28800` |
| `--lg-g-bg-color-teal-translucent-soft` | `rgba(0, 229, 229, 0.08)` | `rgba(0, 229, 229, 0.08)` |
| `--lg-g-bg-color-teal-default` | `#00BFB8` | `#00BFB8` |
| `--lg-g-bg-color-purple-translucent-soft` | `rgba(143, 64, 255, 0.08)` | `rgba(143, 64, 255, 0.08)` |
| `--lg-g-bg-color-purple-faint` | `#F9F5FF` | `rgba(143, 64, 255, 0.12)` |
| `--lg-g-bg-color-purple-default` | `#7F2AF3` | `#7F2AF3` |
| `--lg-g-bg-color-yellow-translucent-soft` | `rgba(255, 229, 0, 0.08)` | `rgba(255, 229, 0, 0.08)` |
| `--lg-g-bg-color-cyan-translucent-soft` | `rgba(0, 163, 244, 0.08)` | `rgba(0, 163, 244, 0.08)` |
| `--lg-g-bg-color-cyan-default` | `#0083D4` | `#0083D4` |
| `--lg-g-bg-color-pink-translucent-soft` | `rgba(255, 36, 109, 0.08)` | `rgba(255, 36, 109, 0.08)` |
| `--lg-g-bg-color-pink-default` | `#ED1165` | `#ED1165` |
| `--lg-g-bg-color-fuchsia-faint` | `#FFF2FC` | `rgba(248, 88, 208, 0.12)` |
| `--lg-g-bg-color-fuchsia-faint-dark` | `#FFF2FC` | `#272326` |
| `--lg-g-bg-color-emerald-faint` | `#EBFEF7` | `rgba(8, 204, 80, 0.12)` |
| `--lg-g-bg-color-indigo-faint` | `#F5F6FF` | `rgba(81, 85, 246, 0.12)` |
| `--lg-g-bg-color-indigo-faint-dark` | `#F5F6FF` | `#222327` |
| `--lg-g-bg-color-gray-subtle` | `#F7F8FA` | `#F7F8FA` |
| `--lg-g-bg-color-emerald-translucent-soft` | `rgba(8, 199, 135, 0.08)` | `rgba(8, 199, 135, 0.08)` |
| `--lg-g-bg-color-emerald-default` | `#009D72` | `#009D72` |
| `--lg-g-bg-color-lime-translucent-soft` | `rgba(116, 215, 11, 0.08)` | `rgba(116, 215, 11, 0.08)` |
| `--lg-g-bg-color-lime-default` | `#5FBA04` | `#5FBA04` |
| `--lg-g-bg-color-indigo-translucent-soft` | `rgba(81, 85, 246, 0.08)` | `rgba(81, 85, 246, 0.08)` |
| `--lg-g-bg-color-indigo-default` | `#4343F5` | `#4343F5` |
| `--lg-g-bg-color-violet-translucent-soft` | `rgba(120, 88, 249, 0.08)` | `rgba(120, 88, 249, 0.08)` |
| `--lg-g-bg-color-violet-default` | `#572FF7` | `#572FF7` |
| `--lg-g-bg-color-fuchsia-translucent-soft` | `rgba(248, 88, 208, 0.08)` | `rgba(248, 88, 208, 0.08)` |
| `--lg-g-bg-color-fuchsia-default` | `#ED1DB9` | `#ED1DB9` |
| `--lg-g-bg-color-page-default` | `#F7F7FA` | `#121214` |
| `--lg-g-bg-color-white` | `#FAFAFA` | `#191A1B` |
| `--lg-g-bg-color-navigation` | `#F1F1F6` | `#19191B` |
| `--lg-g-bg-color-white-tabs` | `rgba(255, 255, 255, 0.64)` | `rgba(255, 255, 255, 0.08)` |
| `--lg-g-bg-color-white-default` | `rgba(255, 255, 255, 0.46)` | `rgba(0, 0, 0, 0.46)` |
| `--lg-g-bg-color-success-translucent-subtle` | `rgba(8, 204, 80, 0.06)` | `rgba(8, 204, 80, 0.08)` |
| `--lg-g-bg-color-blue-translucent-subtle` | `rgba(77, 137, 255, 0.06)` | `rgba(77, 137, 255, 0.08)` |
| `--lg-g-bg-color-blue-translucent-muted` | `rgba(77, 137, 255, 0.12)` | `rgba(77, 137, 255, 0.28)` |
| `--lg-g-bg-color-table-default` | `#F9F9F9` | `#252526` |
| `--lg-g-bg-color-white-bg1` | `#FFFFFF` | `rgba(255, 255, 255, 0.04)` |
| `--lg-g-bg-color-white-bg2` | `rgba(255, 255, 255, 0.82)` | `rgba(255, 255, 255, 0.06)` |
| `--lg-g-bg-color-white-bg3` | `#FFFFFF` | `rgba(255, 255, 255, 0.06)` |
| `--lg-g-bg-color-white-tabs2` | `rgba(255, 255, 255, 0.82)` | `rgba(255, 255, 255, 0.12)` |
| `--lg-g-bg-color-black-people` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `--lg-g-bg-color-black-translucent-soft` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.08)` |
| `--lg-g-bg-color-black-translucent-muted` | `rgba(0, 0, 0, 0.02)` | `rgba(255, 255, 255, 0.06)` |
| `--lg-g-bg-color-color` | `#E4EEFF` | `#E4EEFF` |

#### 边框色 border（61）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `--lg-g-border-color-black-faint` | `rgba(0, 0, 0, 0.03)` | `rgba(255, 255, 255, 0.03)` |
| `--lg-g-border-color-black-dim` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.04)` |
| `--lg-g-border-color-black-subtle` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.03)` |
| `--lg-g-border-color-black-soft` | `rgba(0, 0, 0, 0.08)` | `rgba(255, 255, 255, 0.12)` |
| `--lg-g-border-color-black-muted` | `rgba(0, 0, 0, 0.12)` | `rgba(255, 255, 255, 0.18)` |
| `--lg-g-border-color-black-moderate` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.28)` |
| `--lg-g-border-color-black-emphasis` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `--lg-g-border-color-black-intense` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `--lg-g-border-color-primary-soft` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `--lg-g-border-color-primary-low` | `#6D80FF` | `#6D80FF` |
| `--lg-g-border-color-primary-default` | `#495DFF` | `#495DFF` |
| `--lg-g-border-color-primary-emphasis` | `#3B47F2` | `#3B47F2` |
| `--lg-g-border-color-warning-translucent-soft` | `rgba(255, 119, 0, 0.08)` | `rgba(255, 119, 0, 0.12)` |
| `--lg-g-border-color-warning-subtle` | `#FFE8D6` | `#964009` |
| `--lg-g-border-color-warning-default` | `#FF7700` | `#FF7700` |
| `--lg-g-border-color-danger-translucent-soft` | `rgba(255, 41, 59, 0.08)` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-border-color-danger-subtle` | `#FFE0E3` | `#991519` |
| `--lg-g-border-color-danger-muted` | `#FF9EA6` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-border-color-danger-low` | `#FF293B` | `rgba(255, 41, 59, 0.46)` |
| `--lg-g-border-color-danger-default` | `#F12234` | `rgba(255, 41, 59, 0.28)` |
| `--lg-g-border-color-danger-emphasis` | `#DA0B20` | `#DA0B20` |
| `--lg-g-border-color-success-translucent-soft` | `rgba(8, 204, 80, 0.08)` | `rgba(8, 204, 80, 0.12)` |
| `--lg-g-border-color-success-subtle` | `#DBFFE1` | `#0C5B31` |
| `--lg-g-border-color-success-default` | `#04B545` | `#04B545` |
| `--lg-g-border-color-blue-translucent-soft` | `rgba(77, 137, 255, 0.08)` | `rgba(77, 137, 255, 0.12)` |
| `--lg-g-border-color-blue-subtle` | `#E4EEFF` | `#183F96` |
| `--lg-g-border-color-blue-default` | `#2970FF` | `#2970FF` |
| `--lg-g-border-color-black-default` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `--lg-g-border-color-warning-translucent-muted` | `rgba(255, 119, 0, 0.12)` | `rgba(255, 119, 0, 0.12)` |
| `--lg-g-border-color-danger-translucent-muted` | `rgba(255, 41, 59, 0.12)` | `rgba(255, 41, 59, 0.12)` |
| `--lg-g-border-color-success-translucent-muted` | `rgba(8, 204, 80, 0.12)` | `rgba(8, 204, 80, 0.12)` |
| `--lg-g-border-color-blue-translucent-default` | `rgba(77, 137, 255, 0.12)` | `rgba(77, 137, 255, 0.12)` |
| `--lg-g-border-color-amber-default` | `#E28800` | `#E28800` |
| `--lg-g-border-color-teal-default` | `#00BFB8` | `#00BFB8` |
| `--lg-g-border-color-emerald-default` | `#009D72` | `#009D72` |
| `--lg-g-border-color-lime-default` | `#5FBA04` | `#5FBA04` |
| `--lg-g-border-color-cyan-default` | `#0083D4` | `#0083D4` |
| `--lg-g-border-color-purple-default` | `#7F2AF3` | `#7F2AF3` |
| `--lg-g-border-color-indigo-default` | `#4343F5` | `#4343F5` |
| `--lg-g-border-color-violet-default` | `#572FF7` | `#572FF7` |
| `--lg-g-border-color-fuchsia-default` | `#ED1DB9` | `#ED1DB9` |
| `--lg-g-border-color-pink-default` | `#ED1165` | `#ED1165` |
| `--lg-g-border-color-black-stroke` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.08)` |
| `--lg-g-border-color-warning-muted` | `#FFBE90` | `#BA5002` |
| `--lg-g-border-color-success-muted` | `#7AEB9C` | `#0C5B31` |
| `--lg-g-border-color-white-heavy` | `#FFFFFF` | `#FFFFFF` |
| `--lg-g-border-color-primary-translucent-moderate` | `rgba(109, 128, 255, 0.28)` | `rgba(109, 128, 255, 0.28)` |
| `--lg-g-border-color-warning-translucent-moderate` | `rgba(255, 119, 0, 0.28)` | `rgba(255, 119, 0, 0.28)` |
| `--lg-g-border-color-danger-translucent-moderate` | `rgba(255, 41, 59, 0.28)` | `rgba(255, 41, 59, 0.28)` |
| `--lg-g-border-color-success-translucent-moderate` | `rgba(8, 204, 80, 0.28)` | `rgba(8, 204, 80, 0.28)` |
| `--lg-g-border-color-blue-translucent-moderate` | `rgba(77, 137, 255, 0.28)` | `rgba(77, 137, 255, 0.28)` |
| `--lg-g-border-color-amber-translucent-moderate` | `rgba(255, 178, 0, 0.28)` | `rgba(255, 178, 0, 0.28)` |
| `--lg-g-border-color-teal-translucent-moderate` | `rgba(0, 229, 229, 0.28)` | `rgba(0, 229, 229, 0.28)` |
| `--lg-g-border-color-emerald-translucent-moderate` | `rgba(8, 199, 135, 0.28)` | `rgba(8, 199, 135, 0.28)` |
| `--lg-g-border-color-lime-translucent-moderate` | `rgba(116, 215, 11, 0.28)` | `rgba(116, 215, 11, 0.28)` |
| `--lg-g-border-color-cyan-translucent-moderate` | `rgba(0, 163, 244, 0.28)` | `rgba(0, 163, 244, 0.28)` |
| `--lg-g-border-color-purple-translucent-moderate` | `rgba(143, 64, 255, 0.28)` | `rgba(143, 64, 255, 0.28)` |
| `--lg-g-border-color-indigo-translucent-moderate` | `rgba(81, 85, 246, 0.28)` | `rgba(81, 85, 246, 0.28)` |
| `--lg-g-border-color-violet-translucent-moderate` | `rgba(120, 88, 249, 0.28)` | `rgba(120, 88, 249, 0.28)` |
| `--lg-g-border-color-fuchsia-translucent-moderate` | `rgba(248, 88, 208, 0.28)` | `rgba(248, 88, 208, 0.28)` |
| `--lg-g-border-color-pink-translucent-moderate` | `rgba(255, 36, 109, 0.28)` | `rgba(255, 36, 109, 0.28)` |
#### 其他（4）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `--lg-g-shadow-color-black-subtle` | `rgba(0, 0, 0, 0.03)` | `rgba(0, 0, 0, 0.12)` |
| `--lg-g-shadow-color-black-muted` | `rgba(0, 0, 0, 0.08)` | `rgba(0, 0, 0, 0.08)` |
| `--lg-g-shadow-color-moderate` | `rgba(0, 0, 0, 0.18)` | `rgba(0, 0, 0, 0.18)` |
| `--lg-g-shadow-color-black-large` | `rgba(0, 0, 0, 0.12)` | `rgba(0, 0, 0, 0.12)` |
