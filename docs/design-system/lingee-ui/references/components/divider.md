# Divider 分割线

用于分隔内容区块，使页面结构更清晰。

- 导入：`import { Divider } from "lingee-ui";`
- 可用类型：`DividerProps`, `DividerVariant`, `DividerOrientation`

## 最小示例

```tsx
import { Divider } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div>
      <p>Content above</p>
      <Divider />
      <p>Content below</p>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `orientation` | 分割线方向 | `"horizontal" \| "vertical"` | `"horizontal"` |
| `variant` | 颜色变体 | `"default" \| "muted" \| "emphasis"` | `"default"` |
| `spacing` | 外间距（px） | `number` | - |
