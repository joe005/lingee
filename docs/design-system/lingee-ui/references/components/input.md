# Input 输入框

用于接收用户的文本输入。

- 导入：`import { Input } from "lingee-ui";`
- 可用类型：`InputProps`, `InputSize`, `InputShape`

## 最小示例

```tsx
import { Input } from "lingee-ui";

export default function BasicDemo() {
  return <Input placeholder="Enter text" />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `size` | 输入框尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `shape` | 输入框形状 | `"default" \| "round"` | `"default"` |
| `prefix` | 前缀内容 | `ReactNode` | - |
| `suffix` | 后缀内容 | `ReactNode` | - |
| `allowClear` | 是否显示清空按钮 | `boolean` | `false` |
| `error` | 错误状态 | `boolean` | `false` |
| `disabled` | 禁用状态 | `boolean` | `false` |
| `collapsed` | 折叠为正方形，仅展示单个插槽；受控，展开时机由 `onClick` 自行处理 | `boolean` | `false` |
| `autoFocusOnExpand` | 折叠切换为展开时是否自动聚焦；布局驱动展开的场景传 `false` 自行控制聚焦时机 | `boolean` | `true` |
| `onPressEnter` | 按下 Enter 键回调 | `(e: KeyboardEvent) => void` | - |
| `placeholder` | 占位提示文字 | `string` | - |
| `value` | 输入值（受控） | `string` | - |
| `onChange` | 值变更回调 | `(e: ChangeEvent) => void` | - |
