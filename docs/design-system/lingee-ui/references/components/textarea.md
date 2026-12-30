# Textarea 多行文本框

多行纯文本编辑控件，支持字数统计和自动高度。

- 导入：`import { Textarea } from "lingee-ui";`
- 可用类型：`TextareaProps`, `TextareaAutoSizeConfig`

## 最小示例

```tsx
import { Textarea } from "lingee-ui";

export default function BasicDemo() {
  return <Textarea placeholder="Please enter content..." rows={4} />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `placeholder` | 占位文本 | `string` | - |
| `rows` | 显示行数，开启 `autoSize` 后失效 | `number` | - |
| `maxLength` | 最大字符数 | `number` | - |
| `showCount` | 是否显示字数统计（需配合 `maxLength`） | `boolean` | `false` |
| `autoSize` | 高度随内容自适应；对象形式约束行数区间 | `boolean \| { minRows?: number; maxRows?: number }` | `false` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `error` | 是否为错误状态 | `boolean` | `false` |
| `value` | 受控值 | `string` | - |
| `onChange` | 值变化回调 | `(e: ChangeEvent<HTMLTextAreaElement>) => void` | - |
| `onPressEnter` | 按下 Enter 时的回调（不含 Shift+Enter） | `(e: KeyboardEvent<HTMLTextAreaElement>) => void` | - |

其余原生 `<textarea>` 属性均可透传。`TextareaProps` 继承 `Omit<TextareaHTMLAttributes, "onChange">`。
