# Flex 弹性布局

弹性布局容器，用于快速搭建横向/纵向排列，避免为简单布局单独写样式文件。

- 导入：`import { Flex } from "lingee-ui";`
- 可用类型：`FlexProps`, `FlexOrientation`, `FlexGapSize`

## 最小示例

```tsx
import { Flex, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Flex gap="small" align="center">
      <Button variant="primary">OK</Button>
      <Button>Cancel</Button>
    </Flex>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `vertical` | 主轴方向是否垂直（等价 `flex-direction: column`） | `boolean` | `false` |
| `orientation` | 主轴方向，与 `vertical` 同时存在时 `vertical` 优先 | `"horizontal" \| "vertical"` | `"horizontal"` |
| `wrap` | 是否换行，布尔值为 `wrap` / `nowrap` 简写 | `boolean \| CSSProperties["flexWrap"]` | `"nowrap"` |
| `justify` | 主轴对齐方式 | `CSSProperties["justifyContent"]` | - |
| `align` | 交叉轴对齐方式 | `CSSProperties["alignItems"]` | - |
| `flex` | `flex` CSS 简写 | `CSSProperties["flex"]` | - |
| `gap` | 间隙，预设值映射设计间距 Token，也可传自定义数值/字符串 | `"small" \| "medium" \| "large" \| string \| number` | - |
| `component` | 自定义渲染的元素类型 | `React.ElementType` | `"div"` |

其余原生 `HTMLAttributes` 均可透传。

### gap 预设

| 值 | 对应 Token |
|----|-----------|
| `small` | `--lg-spacing-x-small` |
| `medium` | `--lg-spacing-medium` |
| `large` | `--lg-spacing-large` |
