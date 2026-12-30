# Checkbox 多选框

在一组选项中进行多项选择。

- 导入：`import { Checkbox, CheckboxGroup } from "lingee-ui";`
- 可用类型：`CheckboxProps`, `CheckboxGroupProps`, `CheckboxSize`

## 最小示例

```tsx
import { Checkbox } from "lingee-ui";

export default function BasicDemo() {
  return <Checkbox defaultChecked>I agree to the terms of service</Checkbox>;
}
```

## API

### Checkbox

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `checked` | 选中状态（受控） | `boolean` | - |
| `defaultChecked` | 默认选中状态（非受控） | `boolean` | `false` |
| `indeterminate` | 半选状态 | `boolean` | `false` |
| `onChange` | 选中变更回调 | `(checked: boolean) => void` | - |
| `disabled` | 禁用 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `children` | label 内容 | `ReactNode` | - |
| `aria-label` | 无障碍名称。默认取自 `children`；只有勾选框本身、文字在组件之外时必须补上 | `string` | - |
| `aria-labelledby` | 关联外部文本作为无障碍名称，与 `aria-label` 二选一 | `string` | - |

### CheckboxGroup

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前选中值（受控） | `string[]` | - |
| `defaultValue` | 默认选中值（非受控） | `string[]` | `[]` |
| `onChange` | 选中值变更回调 | `(value: string[]) => void` | - |
| `disabled` | 禁用整组 | `boolean` | `false` |
| `orientation` | 排列方向 | `"horizontal" \| "vertical"` | `"vertical"` |
| `size` | 尺寸，统一作用于组内所有项 | `"sm" \| "md" \| "lg"` | `"md"` |
