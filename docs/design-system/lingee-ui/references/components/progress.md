# Progress 进度条

展示操作的当前进度，支持线性和环形两种形态。

- 导入：`import { Progress } from "lingee-ui";`
- 可用类型：`ProgressProps`, `ProgressStatus`, `ProgressType`

## 最小示例

```tsx
import { Progress } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 400 }}>
      <Progress percent={30} />
      <Progress percent={70} />
      <Progress percent={100} status="success" />
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `percent` | 进度百分比，-1 为不确定进度 | `number` | `0` |
| `type` | 类型 | `"line" \| "circle"` | `"line"` |
| `size` | 线性进度条高度 / 环形进度条直径 | `number` | 线性 `8`，环形 `80` |
| `status` | 状态 | `"normal" \| "success" \| "error" \| "active"` | `"normal"` |
| `showInfo` | 是否显示进度数值 | `boolean` | `true` |
| `strokeColor` | 进度条颜色 | `string` | - |
| `trailColor` | 轨道颜色 | `string` | - |
| `strokeWidth` | 环形进度条线宽 | `number` | - |
| `format` | 自定义格式化显示 | `(percent: number) => ReactNode` | - |
