# Tooltip 文字提示

鼠标悬停时显示的简短提示信息。

- 导入：`import { Tooltip } from "lingee-ui";`
- 按需导入：`import { Tooltip } from "lingee-ui/tooltip";`
- 可用类型：`TooltipProps`, `TooltipPlacement`

## 最小示例

```tsx
import { Tooltip, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Tooltip content="This is a tooltip.">
      <Button>Hover me</Button>
    </Tooltip>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `content` | 提示内容 | `ReactNode` | - |
| `placement` | 弹出方向 | `"top" \| "bottom" \| "left" \| "right" \| "top-start" \| "top-end" \| ...` | `"top"` |
| `delayDuration` | hover 延迟展示时间（ms） | `number` | `200` |
| `arrow` | 是否显示箭头 | `boolean` | `true` |
| `sideOffset` | 箭头尖端与触发元素的间距（px） | `number` | `4` |
| `maxWidth` | 浮层最大宽度（px），覆盖档位默认宽度 | `number` | 按档位取 240 / 240 / 320 / 500 |
| `scrollable` | 内容超出限高时滚动（单行档不生效） | `boolean` | `true` |
| `disabled` | 禁用后不渲染浮层，直接展示 `children` | `boolean` | `false` |
| `open` | 受控开关 | `boolean` | - |
| `defaultOpen` | 非受控默认打开状态 | `boolean` | `false` |
| `onOpenChange` | 开关变化回调 | `(open: boolean) => void` | - |
| `container` | 挂载容器；传 `null` 则不使用 Portal（就地渲染） | `HTMLElement \| null` | `document.body` |
| `children` | 触发元素 | `ReactNode` | - |

:::tip
在应用顶层包裹 `LingeeProvider` 后，多个 Tooltip 共享同一个浮层上下文：连续 hover 相邻触发元素时会跳过重复的延迟等待。未包裹时 Tooltip 会各自兜底，功能正常但无此优化。
:::
