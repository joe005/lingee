# Drawer 抽屉

从屏幕边缘滑出的浮层面板，用于承载表单或详情内容。

- 导入：`import { Drawer } from "lingee-ui";`
- 可用类型：`DrawerProps`, `DrawerPlacement`

## 最小示例

```tsx
import { useState } from "react";
import { Drawer, Button } from "lingee-ui";

export default function BasicDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onOpenChange={setOpen} title="Basic drawer">
        <p>This is the drawer content area.</p>
        <p>Click the mask or the close button to dismiss it.</p>
      </Drawer>
    </>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `open` | 是否打开 | `boolean` | - |
| `onOpenChange` | 打开状态变化回调 | `(open: boolean) => void` | - |
| `title` | 标题 | `ReactNode` | - |
| `placement` | 弹出方向 | `"left" \| "right" \| "top" \| "bottom"` | `"right"` |
| `size` | 宽度/高度（取决于方向） | `number` | `378` |
| `closable` | 是否显示关闭按钮 | `boolean` | `true` |
| `mask` | 是否显示遮罩 | `boolean` | `true` |
| `modal` | 是否为模态模式 | `boolean` | `false` |
| `footer` | 底部操作区 | `ReactNode` | - |
| `extra` | 标题栏右侧额外内容 | `ReactNode` | - |
| `destroyOnHidden` | 关闭后是否销毁子节点。`false` 时首次打开后子节点常驻，关闭只隐藏、重开复用原实例（适合承载需保留会话的 iframe）；隐藏期间面板仍挂着 Esc 监听，处于最上层时 Esc 事件会被标记 `defaultPrevented` | `boolean` | `true` |
| `zIndex` | 自定义 z-index，优先于 Provider 基线 | `number` | - |
| `children` | 内容区域 | `ReactNode` | - |
