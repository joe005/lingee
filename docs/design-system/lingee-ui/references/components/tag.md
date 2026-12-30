# Tag 标签

用于标记和分类的小型标签元素。

- 导入：`import { Tag } from "lingee-ui";`
- 可用类型：`TagProps`, `TagPresetColor`, `TagSize`, `TagShape`, `TagVariant`

## 最小示例

```tsx
import { Tag } from "lingee-ui";
export default function BasicDemo() {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <Tag variant="text">Text</Tag>
      <Tag variant="tint">Tint</Tag>
      <Tag variant="filled">Filled</Tag>
      <Tag variant="line">Line</Tag>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `color` | 标签颜色 | `"info" \| "primary" \| "success" \| "warning" \| "danger" \| "amber" \| "yellow" \| "cyan" \| "purple" \| string` | `"info"` |
| `variant` | 视觉变体 | `"text" \| "tint" \| "filled" \| "line" \| "gradient" \| "glow"` | `"tint"` |
| `size` | 标签尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `shape` | 圆角形状（仅 `text` / `tint` / `filled` / `line` 生效） | `"pill" \| "rounded"` | `"pill"` |
| `icon` | 前缀图标 | `ReactNode` | - |
| `background` | 自定义背景 | `string` | - |
| `closable` | 是否可关闭 | `boolean` | `false` |
| `onClose` | 关闭回调 | `(e: MouseEvent) => void` | - |
| `children` | 子内容 | `ReactNode` | - |

### 变体说明

| 变体 | 圆角 | 背景 | 装饰 | 适用场景 |
|------|------|------|------|----------|
| `text` | 由 `shape` 决定 | 透明 | - | 通用标记、分类 |
| `tint` | 由 `shape` 决定 | 同色 8% 纯色浅底 | - | 通用标记、分类 |
| `filled` | 由 `shape` 决定 | 同色实底，文字反白 | - | 通用标记、分类 |
| `line` | 由 `shape` 决定 | 透明 | 1px 同色描边 | 通用标记、分类 |
| `gradient` | 8px | 同色 12% → 3% 斜向渐变 | - | 提示类徽标 |
| `glow` | 12px | 同色 8/12% → 28% 渐变 | 两层模糊光斑 | 等级类徽标 |

`text`、`tint`、`filled`、`line` 是同一组通用风格，区别仅在底色与描边的处理，按所需的视觉强调程度选用。

`text` / `filled` / `line` 的配色取自组件层 Token，`yellow` 无对应定义，传入时降级为 `tint`（类名与样式均按 `tint` 输出）。自定义色值不降级：`text` 文字取该色，`filled` 以该色为底、文字反白，`line` 文字与描边取该色。

`glow` 的 `purple` 使用 128.7° 斜向渐变，`yellow` / `cyan` 使用自上而下的纵向渐变。

### 样式变量

以下 CSS 变量可在消费方覆盖，用于微调间距、图标尺寸、描边色与光斑配色：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `--_tag-gap` | 图标与文字间距 | `2px`（gradient `4px`、glow `10px`） |
| `--_tag-icon-size` | 图标尺寸 | `14px`（`size="lg"` 与 gradient 的 `danger` 为 `16px`） |
| `--_tag-font-weight` | 字重 | `400`（glow 为 `500`） |
| `--_tag-border-color` | 描边色（仅 line） | 按 `color` 取组件层 Token，自定义色值时与文字同色 |
| `--_tag-gradient-from` | 渐变起始色（gradient / glow） | 按 `color` 取同色 12%（glow 的 `purple` 为 8%） |
| `--_tag-gradient-to` | 渐变结束色（gradient / glow） | gradient 取同色 3%，glow 取 28% |
| `--_tag-glow-primary` | 底层光斑色（仅 glow） | 按 `color` 取对应装饰色 |
| `--_tag-glow-secondary` | 高光层光斑色（仅 glow） | `rgba(255, 255, 255, 0.64)`（`purple` 为 `0.59`） |
