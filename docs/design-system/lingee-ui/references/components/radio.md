# Radio 单选

单选框组件，用于在一组互斥选项中选择一个。

- 导入：`import { RadioGroup, RadioItem } from "lingee-ui";`
- 可用类型：`RadioGroupProps`, `RadioItemProps`, `RadioSize`

## 最小示例

```tsx
import { RadioGroup, RadioItem } from "lingee-ui";

export default function BasicDemo() {
  return (
    <RadioGroup defaultValue="a">
      <RadioItem value="a">Option A</RadioItem>
      <RadioItem value="b">Option B</RadioItem>
      <RadioItem value="c">Option C</RadioItem>
    </RadioGroup>
  );
}
```

## API

### RadioGroup

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 受控选中值 | `string` | - |
| `defaultValue` | 默认选中值 | `string` | - |
| `onChange` | 选中值变化回调 | `(value: string) => void` | - |
| `disabled` | 是否整组禁用 | `boolean` | `false` |
| `orientation` | 排列方向 | `"horizontal" \| "vertical"` | `"vertical"` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `name` | 组名（用于原生 form） | `string` | - |
| `children` | 子元素（`RadioItem` 列表） | `ReactNode` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### RadioItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 选项值 | `string` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `children` | 标签文本 | `ReactNode` | - |
