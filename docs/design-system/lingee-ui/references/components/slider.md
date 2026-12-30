# Slider 数值滑块

滑动输入器，用于在数值区间内进行选择。

- 导入：`import { Slider } from "lingee-ui";`
- 可用类型：`SliderProps`, `SliderSize`

## 最小示例

```tsx
import { useState } from "react";
import { Slider } from "lingee-ui";

export default function BasicDemo() {
  const [value, setValue] = useState([50]);

  return (
    <div style={{ width: 300 }}>
      <Slider value={value} onChange={setValue} />
      <p style={{ marginTop: 12, fontSize: 14, color: "var(--lg-g-fg-color-black-muted)" }}>
        Current value: {value[0]}
      </p>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前值（受控） | `number[]` | - |
| `defaultValue` | 默认值（非受控） | `number[]` | `[0]` |
| `onChange` | 值变化回调 | `(value: number[]) => void` | - |
| `min` | 最小值 | `number` | `0` |
| `max` | 最大值 | `number` | `100` |
| `step` | 步长 | `number` | `1` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `orientation` | 方向 | `"horizontal" \| "vertical"` | `"horizontal"` |
| `tooltip` | 是否显示 Tooltip | `boolean` | `true` |
| `tipFormatter` | Tooltip 格式化 | `(value: number) => string` | - |
| `onValueCommit` | 拖拽结束时回调，适合只在最终值上触发请求的场景 | `(value: number[]) => void` | - |
