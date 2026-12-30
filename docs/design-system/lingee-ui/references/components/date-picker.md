# DatePicker 日期选择器

用于选择日期的输入组件。

- 导入：`import { DatePicker } from "lingee-ui";`
- 可用类型：`DatePickerProps`, `DatePickerSize`

## 最小示例

```tsx
import { useState } from "react";
import { DatePicker } from "lingee-ui";

export default function BasicDemo() {
  const [value, setValue] = useState<Date | null>(null);

  return (
    <div style={{ width: 292 }}>
      {/* 不传 placeholder，展示组件跟随 Provider 语言的默认占位符 */}
      <DatePicker value={value} onChange={(v) => setValue(v)} />
      <p style={{ marginTop: 12, fontSize: 14, color: "var(--lg-g-fg-color-black-muted)" }}>
        {value ? value.toLocaleDateString() : "—"}
      </p>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前日期（受控） | `Date \| null` | - |
| `defaultValue` | 默认日期（非受控） | `Date` | - |
| `onChange` | 日期变化回调 | `(date: Date \| null) => void` | - |
| `placeholder` | 占位文本 | `string` | `"年/月/日"` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `format` | 日期格式 | `string` | `"yyyy/MM/dd"` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `error` | 是否显示错误状态 | `boolean` | `false` |
| `errorMessage` | 错误提示信息 | `string` | - |
| `disabledDate` | 禁用日期判断函数 | `(date: Date) => boolean` | - |
| `minDate` | 最小可选日期 | `Date` | - |
| `maxDate` | 最大可选日期 | `Date` | - |
| `allowClear` | 是否允许清除 | `boolean` | `true` |
| `showToday` | 是否显示今天按钮 | `boolean` | `true` |
| `weekStartsOn` | 一周起始日，`0` 为周日 | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | `1` |
| `getPopupContainer` | 浮层挂载容器，用于在 `overflow` 裁剪的滚动容器内就地挂载 | `() => HTMLElement` | - |
| `onOpenChange` | 面板展开/收起回调 | `(open: boolean) => void` | - |
