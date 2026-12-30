# Alert 消息通知

消息提示组件，用于页面中展示重要的提示信息。

- 导入：`import { Alert } from "lingee-ui";`
- 可用类型：`AlertProps`, `AlertType`

## 最小示例

```tsx
import { Alert } from "lingee-ui";

export default function BasicDemo() {
  return <Alert type="info">This is an informational message.</Alert>;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `type` | 提示类型 | `"info" \| "success" \| "warning" \| "error" \| "default"` | `"info"` |
| `title` | 标题内容 | `ReactNode` | - |
| `description` | 描述/正文内容 | `ReactNode` | - |
| `items` | 多行列表描述 | `ReactNode[]` | - |
| `closable` | 是否显示关闭按钮 | `boolean` | `true` |
| `onClose` | 关闭回调 | `(e: MouseEvent) => void` | - |
| `icon` | 前缀图标，`false` 隐藏图标 | `ReactNode \| false` | - |
| `action` | 操作区（右侧按钮/链接） | `ReactNode` | - |
| `children` | 子内容（替代 description 使用） | `ReactNode` | - |
