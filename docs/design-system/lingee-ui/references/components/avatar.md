# Avatar 头像

头像组件，用于展示用户头像或图标，支持图片、文字、默认图标三种形态。

- 导入：`import { Avatar, AvatarGroup } from "lingee-ui";`
- 可用类型：`AvatarProps`, `AvatarGroupProps`

## 最小示例

```tsx
import { Avatar } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <Avatar size={64} src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" />
      <Avatar size={48} src="https://api.dicebear.com/7.x/avataaars/svg?seed=Luna" />
      <Avatar size={32} src="https://api.dicebear.com/7.x/avataaars/svg?seed=Max" />
    </div>
  );
}
```

## Avatar API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `src` | 头像图片地址 | `string` | - |
| `alt` | 图片加载失败时的替代文字 | `string` | - |
| `size` | 头像尺寸（px） | `number` | `32` |
| `shape` | 头像形状 | `"circle" \| "square"` | `"circle"` |
| `icon` | 自定义图标 | `ReactNode` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |
| `onError` | 图片加载失败回调 | `() => void` | - |

## AvatarGroup API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `max` | 最多显示数量，超出显示 +N | `number` | `5` |
| `size` | 头像尺寸（px） | `number` | `32` |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |
| `children` | 子元素（Avatar 列表） | `ReactNode` | - |
