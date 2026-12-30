# Switch 开关

用于在两个互斥状态之间切换，如启用/禁用。

- 导入：`import { Switch } from "lingee-ui";`
- 可用类型：`SwitchProps`, `SwitchSize`

## 最小示例

```tsx
import { Switch } from "lingee-ui";

export default function BasicDemo() {
  return <Switch defaultChecked />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `checked` | 开关状态（受控） | `boolean` | - |
| `defaultChecked` | 默认开关状态（非受控） | `boolean` | `false` |
| `onChange` | 状态变更回调 | `(checked: boolean) => void` | - |
| `size` | 开关尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `disabled` | 禁用状态 | `boolean` | `false` |
