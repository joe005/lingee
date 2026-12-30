# EllipsisTooltip 省略提示

单行省略文本，仅在真正被截断时才悬停显示完整内容。

- 导入：`import { EllipsisTooltip } from "lingee-ui";`
- 可用类型：`EllipsisTooltipProps`

## 最小示例

```tsx
import { EllipsisTooltip } from "lingee-ui";

const LONG_TEXT =
  "A rather long single-line text that gets clipped and reveals its full content on hover";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 240 }}>
      {/* Clipped: hover reveals the full text */}
      <EllipsisTooltip content={LONG_TEXT}>{LONG_TEXT}</EllipsisTooltip>

      {/* Not clipped: no tooltip, so it never repeats visible content */}
      <EllipsisTooltip content="Short text">Short text</EllipsisTooltip>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `content` | 提示内容，为空时不弹出 | `ReactNode` | - |
| `children` | 文本内容 | `ReactNode` | - |
| `as` | 容器标签 | `"span" \| "div"` | `"span"` |
| `ellipsis` | 是否自带单行省略样式 | `boolean` | `true` |
| `threshold` | 触发阈值（0~1），文本宽度超过 `容器宽度 × threshold` 时弹出 | `number` | `1` |
| `maxLength` | 提示内容最大字符数，超出截断 | `number` | `2000` |
| `anchorClassName` | 祖先 className，浮层最大宽度对齐该祖先 | `string` | - |
| `getPopupContainer` | 浮层挂载容器，接收触发节点 | `(node: HTMLElement) => HTMLElement` | - |
| `placement` | 弹出方向 | `TooltipPlacement` | `"top"` |
| `maxWidth` | 浮层最大宽度（px），`anchorClassName` 命中时以后者为准 | `number` | `280` |
| `disabled` | 禁用后不渲染浮层，直接展示 `children` | `boolean` | `false` |
| `delayDuration` | hover 延迟展示时间（ms） | `number` | `200` |
| `sideOffset` | 浮层与触发元素的间距（px） | `number` | `6` |
| `arrow` | 是否显示箭头 | `boolean` | `true` |
| `defaultOpen` | 非受控默认打开状态 | `boolean` | `false` |
| `scrollable` | 内容超出限高时是否滚动；传 `false` 则完整撑开 | `boolean` | `true` |

其余属性继承 `Omit<TooltipProps, "children" \| "content" \| "open" \| "onOpenChange" \| "container">`。

其余属性透传给 `Tooltip`（`delayDuration`、`sideOffset`、`arrow` 等）。
