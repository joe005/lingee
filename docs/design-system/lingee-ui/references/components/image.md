# Image 图片预览

图片展示组件，支持点击放大预览、旋转、缩放等操作。

- 导入：`import { Image } from "lingee-ui";`
- 可用类型：`ImageProps`, `PreviewType`, `ImagePreviewGroupProps`, `PreviewGroupType`, `CoverConfig`, `TransformType`, `TransformAction`, `ImgInfo`

## 最小示例

```tsx
import { Image } from "lingee-ui";

export default function BasicDemo() {
  return (
    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      alt="Sample image"
      width={200}
      height={200}
      style={{ objectFit: "cover", borderRadius: 8 }}
    />
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `src` | 图片地址 | `string` | - |
| `alt` | 替代文本 | `string` | - |
| `width` | 宽度 | `number \| string` | - |
| `height` | 高度 | `number \| string` | - |
| `preview` | 预览配置，`false` 禁用预览 | `boolean \| { src?, cover?, open?, onOpenChange? }` | `true` |
| `fallback` | 加载失败兜底图地址 | `string` | - |
| `placeholder` | 加载占位 | `boolean \| ReactNode \| { progress }` | - |
| `style` | 自定义样式 | `CSSProperties` | - |
