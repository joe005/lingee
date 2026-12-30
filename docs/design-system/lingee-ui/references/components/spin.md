# Spin 加载中

用于页面和区域的加载中状态指示器。

- 导入：`import { Spin } from "lingee-ui";`
- 可用类型：`SpinProps`, `SpinSize`

## 最小示例

```tsx
import { Spin } from "lingee-ui";

export default function BasicDemo() {
  return <Spin spinning size="lg" />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `spinning` | 是否显示加载 | `boolean` | `true` |
| `tip` | 加载提示文本 | `string` | - |
| `children` | 包裹内容（容器模式） | `ReactNode` | - |
