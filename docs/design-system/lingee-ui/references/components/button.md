# Button 按钮

用于触发一个操作，是用户与系统交互的基础元素。

- 导入：`import { Button } from "lingee-ui";`
- 按需导入：`import { Button } from "lingee-ui/button";`
- 可用类型：`ButtonProps`, `ButtonVariant`, `ButtonShape`, `ButtonSize`

## 最小示例

```tsx
import { Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <Button variant="primary">Primary</Button>
      <Button variant="default">Default</Button>
      <Button variant="text">Text</Button>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `variant` | 按钮变体 | `"primary" \| "filled" \| "default" \| "text" \| "link-plain" \| "link"` | `"default"` |
| `size` | 按钮尺寸 | `"sm" \| "md" \| "std" \| "lg"` | `"md"` |
| `shape` | 按钮形状 | `"default" \| "round" \| "circle"` | `"default"` |
| `icon` | 图标插槽 | `ReactNode` | - |
| `iconPosition` | 图标位置 | `"start" \| "end"` | `"start"` |
| `danger` | 危险态 | `boolean` | `false` |
| `ghost` | 透明背景 | `boolean` | `false` |
| `loading` | 加载状态 | `boolean` | `false` |
| `disabled` | 禁用状态 | `boolean` | `false` |
| `tooltip` | Tooltip 文字 | `string` | - |
| `onClick` | 点击回调 | `(e: MouseEvent) => void` | - |
| `children` | 子内容 | `ReactNode` | - |
