# Popover 气泡弹出层

点击/悬停在元素上时弹出气泡式浮层，用于承载更多内容。

- 导入：`import { Popover, PopoverTrigger, PopoverAnchor, PopoverContent, PopoverArrow, PopoverClose } from "lingee-ui";`
- 按需导入：`import { Popover } from "lingee-ui/popover";`
- 可用类型：`PopoverTriggerAction`, `PopoverProps`, `PopoverTriggerProps`, `PopoverAnchorProps`, `PopoverContentProps`, `PopoverArrowProps`, `PopoverCloseProps`, `PopoverPlacement`

## 最小示例

```tsx
import { Popover, PopoverTrigger, PopoverContent, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Popover>
      <PopoverTrigger>
        <Button>Click me</Button>
      </PopoverTrigger>
      <PopoverContent className="lg-popover--card">
        <p style={{ margin: 0 }}>This is the content of the popover.</p>
      </PopoverContent>
    </Popover>
  );
}
```

## API

### Popover

| 属性              | 说明                                         | 类型                      | 默认值    |
| ----------------- | -------------------------------------------- | ------------------------- | --------- |
| `open`            | 受控打开状态                                 | `boolean`                 | -         |
| `defaultOpen`     | 非受控默认打开状态                           | `boolean`                 | -         |
| `onOpenChange`    | 打开状态变化回调                             | `(open: boolean) => void` | -         |
| `modal`           | 是否为模态模式                               | `boolean`                 | `false`   |
| `trigger`         | 打开方式                                     | `"click" \| "hover"`      | `"click"` |
| `mouseEnterDelay` | `trigger="hover"` 时指针进入后延迟打开（ms） | `number`                  | `100`     |
| `mouseLeaveDelay` | `trigger="hover"` 时指针离开后延迟关闭（ms） | `number`                  | `100`     |
| `children`        | 子元素（Trigger + Content）                  | `ReactNode`               | -         |

### PopoverContent

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `side` | 期望弹出方向；空间不足时可能自动翻转 | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `align` | 沿弹出方向的对齐方式 | `"start" \| "center" \| "end"` | `"center"` |
| `sideOffset` | 弹出层与触发器的间距（px） | `number` | `4` |
| `alignOffset` | 沿对齐轴的偏移（px） | `number` | `0` |
| `collisionPadding` | 与碰撞边界的最小距离（px） | `number` | `8` |
| `hideWhenDetached` | 锚点不可见时自动隐藏浮层，见下方说明 | `boolean` | `true` |
| `container` | Portal 挂载容器；传 `null` 时就地渲染 | `HTMLElement \| null` | `document.body` |
| `className` | 自定义类名；使用 `lg-popover--card` 启用标准卡片外观 | `string` | - |
| `onEscapeKeyDown` | Escape 按下回调，可 `preventDefault` 阻止关闭 | `(event: KeyboardEvent) => void` | - |
| `onPointerDownOutside` | 点击外部回调，可 `preventDefault` 阻止关闭 | `(event: CustomEvent) => void` | - |
| `onFocusOutside` | 焦点移出回调 | `(event: CustomEvent) => void` | - |
| `onInteractOutside` | 外部交互回调（pointerDown + focus） | `(event: CustomEvent) => void` | - |
| `onOpenAutoFocus` | 打开时自动聚焦回调，可 `preventDefault` 阻止自动聚焦 | `(event: Event) => void` | - |
| `onCloseAutoFocus` | 关闭时自动回焦回调，可 `preventDefault` 阻止回焦 | `(event: Event) => void` | - |
| `children` | 浮层内容 | `ReactNode` | - |
