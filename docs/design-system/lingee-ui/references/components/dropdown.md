# Dropdown 下拉菜单

从指定方向弹出的操作菜单列表，支持图标、分组、危险操作、子菜单等。

- 导入：`import { Dropdown, DropdownTrigger, DropdownContent, DropdownItem, DropdownCheckboxItem, DropdownRadioGroup, DropdownRadioItem, DropdownLabel, DropdownSeparator, DropdownGroup, DropdownStatus, DropdownSub, DropdownSubTrigger, DropdownSubContent, DropdownButton } from "lingee-ui";`
- 可用类型：`DropdownEllipsisTooltip`, `DropdownProps`, `DropdownTriggerProps`, `DropdownContentProps`, `DropdownItemProps`, `DropdownCheckboxItemProps`, `DropdownRadioGroupProps`, `DropdownRadioItemProps`, `DropdownLabelProps`, `DropdownSeparatorProps`, `DropdownGroupProps`, `DropdownStatusProps`, `DropdownStatusType`, `DropdownStatusText`, `DropdownSubProps`, `DropdownSubTriggerProps`, `DropdownSubContentProps`, `DropdownItemData`, `DropdownMenuItemData`, `DropdownSeparatorData`, `DropdownLabelData`, `DropdownButtonProps`

## 最小示例

```tsx
import { Dropdown, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Dropdown
      items={[
        { key: "edit", label: "Edit" },
        { key: "copy", label: "Copy" },
        { key: "share", label: "Share" },
      ]}
    >
      <Button>Actions</Button>
    </Dropdown>
  );
}
```

## API

### Dropdown

| 属性             | 说明                                                       | 类型                                     | 默认值  |
| ---------------- | ---------------------------------------------------------- | ---------------------------------------- | ------- |
| `items`          | 菜单项数据（快捷模式）                                     | `DropdownItemData[]`                     | -       |
| `open`           | 受控打开状态                                               | `boolean`                                | -       |
| `defaultOpen`    | 非受控默认打开状态                                         | `boolean`                                | `false` |
| `onOpenChange`   | 打开状态变化回调                                           | `(open: boolean) => void`                | -       |
| `modal`          | 是否为模态弹出                                             | `boolean`                                | `false` |
| `disabled`       | 是否禁用                                                   | `boolean`                                | `false` |
| `trigger`        | 触发方式，`contextMenu` 为右键打开，见 [右键菜单](#右键菜单) | `"click" \| "contextMenu"`               | `"click"` |
| `selectedKeys`   | 选中项 key 数组（显示勾选）                                | `string[]`                               | -       |
| `loading`        | 加载中，面板显示加载占位                                   | `boolean`                                | `false` |
| `loadError`      | 加载失败，面板显示失败占位（优先级低于 `loading`）         | `boolean`                                | `false` |
| `onRetry`        | 失败占位的重试回调，传入后占位可点击                       | `() => void`                             | -       |
| `statusText`     | 覆盖三态文案，未传的键走语言包                             | `DropdownStatusText`                     | -       |
| `loadingContent` | 自定义加载中内容                                           | `ReactNode`                              | -       |
| `errorContent`   | 自定义失败内容                                             | `ReactNode`                              | -       |
| `emptyContent`   | 自定义空态内容                                             | `ReactNode`                              | -       |
| `dropdownRender` | 包裹菜单内容                                               | `(menu: ReactNode) => ReactNode`         | -       |
| `header`         | 固定头部内容                                               | `ReactNode`                              | -       |
| `footer`         | 固定底部内容                                               | `ReactNode`                              | -       |
| `contentProps`   | `items` 快捷模式下面板的定位配置，取值同 `DropdownContent` | `Omit<DropdownContentProps, "children">` | -       |
| `children`       | 触发器元素                                                 | `ReactNode`                              | -       |

### DropdownStatus

面板内三态占位。`items` 模式下由 Dropdown 自动渲染，Compound Component 模式需手动使用。

| 属性          | 说明                               | 类型                              | 默认值     |
| ------------- | ---------------------------------- | --------------------------------- | ---------- |
| `status`      | 占位状态                           | `"loading" \| "empty" \| "error"` | -          |
| `description` | 覆盖该状态的默认文案               | `ReactNode`                       | 取自语言包 |
| `onRetry`     | 重试回调，仅 `status="error"` 生效 | `() => void`                      | -          |
| `className`   | 额外类名                           | `string`                          | -          |

### DropdownSub

| 属性           | 说明                                          | 类型                      | 默认值    |
| -------------- | --------------------------------------------- | ------------------------- | --------- |
| `trigger`      | 展开方式，`click` 为点击展开、再点收起，见 [子菜单](#子菜单) | `"hover" \| "click"`      | `"hover"` |
| `open`         | 受控展开状态                                  | `boolean`                 | -         |
| `defaultOpen`  | 非受控默认展开状态                            | `boolean`                 | `false`   |
| `onOpenChange` | 展开状态变化回调                              | `(open: boolean) => void` | -         |
| `children`     | `DropdownSubTrigger` + `DropdownSubContent`   | `ReactNode`               | -         |

### DropdownSubTrigger

| 属性              | 说明                                                             | 类型                   | 默认值  |
| ----------------- | ---------------------------------------------------------------- | ---------------------- | ------- |
| `icon`            | 前缀图标                                                         | `ReactNode`            | -       |
| `disabled`        | 是否禁用                                                         | `boolean`              | `false` |
| `onMouseEnter`    | 鼠标进入回调，在内部展开子菜单后执行，可用于懒加载数据           | `MouseEventHandler`    | -       |
| `ellipsisTooltip` | 文本溢出时悬浮显示完整内容，见 [长文本溢出提示](#长文本溢出提示) | `boolean \| ReactNode` | -       |
| `children`        | 触发项内容                                                       | `ReactNode`            | -       |

### DropdownSubContent

| 属性               | 说明                                | 类型                                     | 默认值          |
| ------------------ | ----------------------------------- | ---------------------------------------- | --------------- |
| `side`             | 弹出方向                            | `"top" \| "bottom" \| "left" \| "right"` | `"right"`       |
| `align`            | 对齐方式                            | `"start" \| "center" \| "end"`           | `"start"`       |
| `sideOffset`       | 侧向偏移                            | `number`                                 | `8`             |
| `alignOffset`      | 对齐方向偏移（px）                  | `number`                                 | `0`             |
| `collisionPadding` | 碰撞边界内边距（px），防止浮层贴边  | `number`                                 | `8`             |
| `container`        | 挂载容器；传 `null` 则不使用 Portal | `HTMLElement \| null`                    | `document.body` |
| `hideWhenDetached` | 锚点不可见时自动隐藏面板            | `boolean`                                | `true`          |
| `style.maxHeight`  | 覆盖面板高度上限                    | `number \| string`                       | `346`           |
| `footer`           | 固定底部内容（不随列表滚动）        | `ReactNode`                              | -               |
| `children`         | 子菜单内容                          | `ReactNode`                              | -               |

子菜单与主面板同口径限高：默认上限 346px（10 个菜单项），并始终与视口可用空间取较小值，超出部分由内置 ScrollArea 滚动。选项数量不受控的场景（如租户列表）无需额外处理。

承载设计高度更大的自定义面板时才需抬高上限，传 `style={{ maxHeight: ... }}` 或在类名上改 `--lg-dropdown-sub-max-height`：

```less
.myCustomSubPanel {
  // 写面板实际需要的高度，不要写 100vh
  --lg-dropdown-sub-max-height: 420px;
}
```

给一个具体像素值而非 `100vh`：视口兜底依赖 Radix 注入的 `--radix-popover-content-available-height`，该变量在未测量完或降级路径下为空，此时若上限也是 `100vh`，`min()` 两边同值，兜底就失效了。

### DropdownContent

| 属性                   | 说明                                             | 类型                                     | 默认值          |
| ---------------------- | ------------------------------------------------ | ---------------------------------------- | --------------- |
| `side`                 | 弹出方向                                         | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"`，右键菜单为 `"right"` |
| `align`                | 对齐方式                                         | `"start" \| "center" \| "end"`           | `"start"`       |
| `sideOffset`           | 与触发器沿弹出方向的距离                         | `number`                                 | `4`，右键菜单为 `2` |
| `header`               | 固定头部内容                                     | `ReactNode`                              | -               |
| `footer`               | 固定底部内容                                     | `ReactNode`                              | -               |
| `autoFocusFirstItem`   | 打开时是否聚焦第一项，不传则按输入模态自动判断   | `boolean`                                | -               |
| `borderless`           | 隐藏面板默认描边                                 | `boolean`                                | `false`         |
| `alignOffset`          | 对齐方向偏移（px）                               | `number`                                 | `0`             |
| `collisionPadding`     | 碰撞边界内边距（px），防止浮层贴边               | `number`                                 | `8`             |
| `container`            | 挂载容器；传 `null` 则不使用 Portal              | `HTMLElement \| null`                    | `document.body` |
| `hideWhenDetached`     | 锚点不可见时自动隐藏面板，见下方说明             | `boolean`                                | `true`          |
| `onEscapeKeyDown`      | Escape 按下回调，可 `preventDefault` 阻止关闭    | `(event: KeyboardEvent) => void`         | -               |
| `onPointerDownOutside` | 点击外部回调，可 `preventDefault` 阻止关闭       | `(event: CustomEvent) => void`           | -               |
| `onInteractOutside`    | 外部交互回调（pointerDown + focus 的合集）       | `(event: CustomEvent) => void`           | -               |
| `onCloseAutoFocus`     | 关闭时自动回焦回调，可 `preventDefault` 阻止回焦 | `(event: Event) => void`                 | -               |

打开面板时的焦点落点默认按最近一次输入方式自动判断：键盘（Enter / Space / Tab / 方向键）打开聚焦第一项，鼠标点击打开则把焦点留在菜单容器上。这样鼠标用户不会看到第一项自带 hover 态，键盘用户仍能看到焦点位置。仅在需要强制某一种行为时才传 `autoFocusFirstItem`。

面板 portal 到 `document.body`，与触发器不在同一棵 DOM 子树，因此触发器被隐藏时面板不会跟着消失。触发器祖先一旦 `display: none`（keep-alive 路由切走只隐藏不卸载就属于这种），它的 `getBoundingClientRect()` 退化为全 0，定位重算后面板会跑到视口左上角。`hideWhenDetached` 默认 `true` 会在触发器不可见时给面板加 `visibility: hidden` + `pointer-events: none`，开合状态不变。子菜单的锚点是父面板里的 `DropdownSubTrigger`，父面板被隐藏时它只是继承了 `visibility: hidden`、仍有盒子，单靠检测自身锚点测不出来，所以子菜单会直接继承父面板的隐藏状态并随之收起，不会跟着父面板错位到左上角。

### DropdownItem

| 属性              | 说明                                     | 类型                     | 默认值  |
| ----------------- | ---------------------------------------- | ------------------------ | ------- |
| `onSelect`        | 选中回调                                 | `(event: Event) => void` | -       |
| `disabled`        | 是否禁用，禁用后不触发 `onSelect`         | `boolean`                | `false` |
| `ariaDisabled`    | 仅展示禁用态并标记 `aria-disabled`，保留 `onSelect`，用于点击后说明原因 | `boolean` | `false` |
| `danger`          | 是否为危险操作（红色）                   | `boolean`                | `false` |
| `icon`            | 前缀图标                                 | `ReactNode`              | -       |
| `description`     | 副标题描述（显示在主文本下方）           | `ReactNode`              | -       |
| `selected`        | 是否选中（显示勾选）                     | `boolean`                | `false` |
| `ellipsisTooltip` | 文本溢出时悬浮显示完整内容，详见下方章节 | `boolean \| ReactNode`   | -       |
| `children`        | 菜单项内容                               | `ReactNode`              | -       |

### 长文本溢出提示

面板宽度默认随内容撑开，长文案会把浮层顶出屏幕。给菜单项传 `ellipsisTooltip` 后文本带最大宽度（240px）并单行截断，**仅在真正被截断时**悬浮显示完整内容 —— 未截断不弹，不会出现重复可见文字的干扰提示。

```tsx
{
  /* true：取 children 作为提示内容 */
}
<DropdownItem ellipsisTooltip>{tenantName}</DropdownItem>;

{
  /* children 是 JSX 时显式传纯文本，否则整块 JSX 会被塞进浮层 */
}
<DropdownItem ellipsisTooltip={file.name}>
  <span>{file.name}</span>
  <Tag>new</Tag>
</DropdownItem>;
```

`DropdownItem` / `DropdownRadioItem` / `DropdownCheckboxItem` / `DropdownSubTrigger` 均支持，`items` 快捷模式在数据项上同名传入即可。

不传该属性时行为与此前完全一致（不限宽、不打点、不弹提示），故存量菜单无需改动。限宽可通过 `--lg-dropdown-label-max-width` 调整：

```less
.my-menu {
  --lg-dropdown-label-max-width: 320px;
}
```

## DropdownButton 触发器按钮

统一的下拉触发器按钮组件，提供两种视觉态：

- **Default**：透明背景 + 深色文字，hover 时浅灰底
- **Selected**：蓝色浅底 + 蓝色文字，支持 hover 显示清除图标
- **Glassy**：半透明白底 + 描边，适用于有色背景

适用于所有 Dropdown / Popover 的触发按钮，替代各处手写的 trigger button，确保高度、间距、hover 背景色统一。

<DemoBox source={dropdownButtonSource}>
  <DropdownButtonDemo />
</DemoBox>

### DropdownButton

| 属性        | 说明                           | 类型                      | 默认值      |
| ----------- | ------------------------------ | ------------------------- | ----------- |
| `children`  | 按钮文本                       | `ReactNode`               | -           |
| `variant`   | 按钮变体                       | `"default" \| "glassy"`   | `"default"` |
| `size`      | 尺寸                           | `"sm" \| "lg"`            | `"sm"`      |
| `icon`      | 前置图标                       | `ReactNode`               | -           |
| `selected`  | 是否已有选中内容（蓝色态）     | `boolean`                 | `false`     |
| `open`      | 是否展开态（箭头旋转 180°）    | `boolean`                 | `false`     |
| `clearable` | hover 时是否显示清除图标       | `boolean`                 | `false`     |
| `hideArrow` | 隐藏箭头（用于纯 toggle 按钮） | `boolean`                 | `false`     |
| `disabled`  | 是否禁用                       | `boolean`                 | `false`     |
| `onClear`   | 清除回调                       | `(e: MouseEvent) => void` | -           |
| `onClick`   | 点击回调                       | `(e: MouseEvent) => void` | -           |
| `className` | 额外类名                       | `string`                  | -           |
