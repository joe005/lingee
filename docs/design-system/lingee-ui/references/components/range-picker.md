# RangePicker 日期范围选择器

用于选择日期范围的输入组件。

- 导入：`import { RangePicker } from "lingee-ui";`
- 可用类型：`RangePickerProps`, `RangePickerSize`, `DateRange`

## 最小示例

```tsx
import { useState } from "react";
import { RangePicker } from "lingee-ui";

export default function BasicDemo() {
  const [value, setValue] = useState(null);

  return (
    <div style={{ width: 320 }}>
      <RangePicker
        value={value}
        onChange={(v) => setValue(v)}
      />
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前日期范围（受控） | `DateRange \| null` | - |
| `defaultValue` | 默认日期范围（非受控） | `DateRange` | - |
| `onChange` | 范围变化回调 | `(range: DateRange \| null) => void` | - |
| `placeholder` | 占位文本 | `[string, string]` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `error` | 是否显示错误状态 | `boolean` | `false` |
| `errorMessage` | 错误提示信息 | `string` | - |
| `minDate` | 最小可选日期 | `Date` | - |
| `maxDate` | 最大可选日期 | `Date` | - |
| `disabledDate` | 禁用日期判断函数 | `(date: Date) => boolean` | - |
| `format` | 日期格式化 | `string` | `"yyyy/MM/dd"` |
| `separator` | 起止日期之间的分隔符 | `string` | `"～"` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `allowClear` | 是否显示清空按钮 | `boolean` | `true` |
| `weekStartsOn` | 一周起始日，`0` 为周日 | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | `1` |
| `getPopupContainer` | 浮层挂载容器，用于在 `overflow` 裁剪的滚动容器内就地挂载 | `() => HTMLElement` | - |
| `onOpenChange` | 面板展开/收起回调 | `(open: boolean) => void` | - |

### DateRange

```ts
interface DateRange {
  from: Date | null;
  to: Date | null;
}
```
