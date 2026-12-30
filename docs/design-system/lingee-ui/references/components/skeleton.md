# Skeleton 骨架屏

在数据加载完成前通过占位图形展示页面结构，降低用户等待焦虑。

- 导入：`import { Skeleton } from "lingee-ui";`
- 可用类型：`SkeletonProps`, `SkeletonVariant`, `SkeletonAnimation`

## 最小示例

```tsx
import { Skeleton } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Skeleton variant="text" width="100%" />
        <Skeleton variant="text" width="80%" />
        <Skeleton variant="text" width="60%" />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Skeleton variant="circle" size={40} />
        <Skeleton variant="rect" width={120} height={36} />
      </div>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `variant` | 形状预设 | `"text" \| "circle" \| "rect"` | `"text"` |
| `width` | 宽度 | `string \| number` | `"100%"` |
| `height` | 高度 | `string \| number` | - |
| `size` | 圆形/方形尺寸（同时设置宽高） | `number` | - |
| `borderRadius` | 圆角 | `string \| number` | - |
| `animation` | 动画类型 | `"shimmer" \| "pulse" \| false` | `"shimmer"` |
