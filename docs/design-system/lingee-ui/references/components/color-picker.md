# ColorPicker 颜色选择器

用于选择颜色值的交互组件。

- 导入：`import { ColorPicker } from "lingee-ui";`
- 可用类型：`ColorPickerProps`, `ColorPickerRgba`, `ColorPickerSize`

## 最小示例

```tsx
import { useState } from "react";
import { ColorPicker } from "lingee-ui";

export default function BasicDemo() {
  const [color, setColor] = useState("#495dff");

  return (
    <div style={{ width: 260 }}>
      <ColorPicker value={color} onChange={setColor} />
      <p style={{ marginTop: 12, fontSize: 14, color: "var(--lg-g-fg-color-black-muted)" }}>
        Current color: {color}
      </p>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 当前颜色值（受控） | `string` | - |
| `defaultValue` | 默认颜色值（非受控） | `string` | - |
| `onChange` | 颜色变化回调，`color` 为 hex（含透明度时为 8 位） | `(color: string, rgba: ColorPickerRgba) => void` | - |
| `onChangeComplete` | 拖拽结束回调，适合只在最终色值上触发请求的场景 | `(color: string, rgba: ColorPickerRgba) => void` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `disabledAlpha` | 是否禁用透明度 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `error` | 是否显示错误状态 | `boolean` | `false` |
| `placement` | 面板弹出方向 | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `avoidRect` | 调色时需要保持可见的对象矩形，使用视口坐标 | `Pick<DOMRectReadOnly, "top" \| "left" \| "width" \| "height">` | - |
| `onOpenChange` | 面板打开或关闭时触发 | `(open: boolean) => void` | - |
| `liveInput` | 输入完整 HEX 或有效透明度时实时预览 | `boolean` | `false` |
| `sideOffset` | 面板与触发器之间的间距（px）。触发器自带内边距时（如工具条上的图标按钮）需把那段空白补进来，否则面板看着贴在容器上 | `number` | `4` |
| `panelExtra` | 面板额外内容（如预设色板） | `ReactNode` | - |
| `placeholder` | 占位文本 | `string` | - |
| `children` | 自定义触发器，需为能接收 ref 与点击事件的单个元素；传入后 `size` / `error` / `placeholder` / `className` / `style` 不再作用于触发器 | `ReactElement` | - |
| `showInput` | 面板内显示十六进制与透明度输入框 | `boolean` | `false` |
| `getPopupContainer` | 浮层挂载容器，打开面板时求值；全屏元素内使用时需返回该元素，否则面板不可见 | `() => HTMLElement` | `document.body` |
| `className` | 默认触发器的自定义类名 | `string` | - |
| `style` | 默认触发器的自定义样式 | `CSSProperties` | - |

`ColorPickerRgba` 为 `{ r: number; g: number; b: number; a: number }`，`r` / `g` / `b` 取 0–255，`a` 取 0–1。
