# TimePicker 时间选择器

用于选择时间的输入组件。

- 导入：`import { TimePicker } from "lingee-ui";`
- 可用类型：`TimePickerProps`, `TimePickerSize`, `TimeValue`

## 最小示例

```tsx
import { useState } from "react";
import { TimePicker } from "lingee-ui";

export default function BasicDemo() {
  const [value, setValue] = useState(null);

  return (
    <div style={{ width: 292 }}>
      {/* 不传 placeholder，展示组件跟随 Provider 语言的默认占位符 */}
      <TimePicker value={value} onChange={(v) => setValue(v)} />
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前时间（受控） | `TimeValue \| null` | - |
| `defaultValue` | 默认时间（非受控） | `TimeValue` | - |
| `onChange` | 时间变化回调 | `(time: TimeValue \| null) => void` | - |
| `placeholder` | 占位文本 | `string` | `"时:分"` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `showSeconds` | 是否显示秒 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `error` | 是否显示错误状态 | `boolean` | `false` |
| `errorMessage` | 错误提示信息 | `string` | - |
| `allowClear` | 是否允许清除 | `boolean` | `true` |
| `getPopupContainer` | 浮层挂载容器，用于在 `overflow` 裁剪的滚动容器内就地挂载 | `() => HTMLElement` | - |
| `onOpenChange` | 面板展开/收起回调 | `(open: boolean) => void` | - |

### TimeValue

```ts
interface TimeValue {
  hour: number;
  minute: number;
  second?: number;
}
```
