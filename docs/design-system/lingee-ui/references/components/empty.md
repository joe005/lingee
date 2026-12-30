# Empty 空状态

当目标区域无数据时展示的空状态占位图，引导用户进行下一步操作。

- 导入：`import { Empty, EmptyCard } from "lingee-ui";`
- 可用类型：`EmptyProps`, `EmptySize`, `EmptyIconComponent`, `EmptyCardProps`, `EmptyCardStatus`, `EmptyCardVariant`, `EmptyCardSpacing`, `EmptyCardAlign`

## 最小示例

```tsx
import { Empty } from "lingee-ui";
import { Search } from "lingee-icon";

export default function BasicDemo() {
  return <Empty icon={Search} description="No data" />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `icon` | 图标：传 lingee-icon 组件自动注入渐变，传 ReactNode 完全自定义，不传使用默认图标 | `ComponentType<SvgIconProps> \| ReactNode` | 默认 DocumentLibrary |
| `description` | 描述文字 | `ReactNode` | - |
| `size` | 尺寸：`lg` 页面级 / `md` 局部（默认）/ `sm` 迷你 | `"sm" \| "md" \| "lg"` | `"md"` |
| `children` | 描述下方的自定义内容（如操作按钮），渲染在 `.lg-empty__extra` 内，间距由组件提供无需自行加 margin | `ReactNode` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义内联样式 | `CSSProperties` | - |

### Empty.Card

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `status` | 状态，决定默认图标与无障碍语义 | `"loading" \| "empty" \| "error"` | - |
| `description` | 描述文案 | `ReactNode` | - |
| `icon` | 覆盖默认图标；传 `null` 不渲染图标 | `ReactNode \| null` | 按 `status` 取 |
| `size` | 尺寸，语义同 `Empty`，透传给内部 `Empty` | `"sm" \| "md" \| "lg"` | `"sm"` |
| `variant` | 留白密度：`block` 区块级 / `inline` 行内轻量 | `"block" \| "inline"` | `"block"` |
| `spacing` | 留白档位。`loose` 为顶部大留白（列表级空态） | `"none" \| "normal" \| "loose"` | `"normal"` |
| `align` | 水平对齐。`start` 用于列表内嵌占位，与上方列表项同一阅读起点；只管对齐不含缩进，需要缩进时由消费方在外层补 `padding` | `"center" \| "start"` | `"center"` |
| `onRetry` | 重试回调。仅 `status="error"` 生效，传入后整体可点击，并自动追加主题色「重试」 | `() => void` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义内联样式 | `CSSProperties` | - |

默认图标：`loading` 用旋转的 `LoaderCircle`，`empty` 用 `Inbox`，`error` 用 `ExclamationCircle`。

**三态等高**：组件按 `variant` + `spacing` 设定 `min-height`，同档位下
`loading` / `empty` / `error` 高度完全一致。

| variant | spacing | 高度 |
|---------|---------|------|
| `block` | `none` | 18px |
| `block` | `normal` | 64px |
| `block` | `loose` | 85px（顶部 44 + 内容 18 + 底部 23） |
| `inline` | `none` | 18px |
| `inline` | `normal` | 26px |
