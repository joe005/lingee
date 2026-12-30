# Toast 全局提示

命令式全局提示组件，用于操作反馈。

- 导入：`import { toast } from "lingee-ui";`
- 按需导入：`import { toast } from "lingee-ui/toast";`
- 可用类型：`ToastAction`, `ToastActionCommand`, `ToastConfig`, `ToastGlobalConfig`, `ToastType`, `HostToastLevel`

## 最小示例

```tsx
import { toast, Button } from "lingee-ui";

export default function BasicDemo() {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <Button onClick={() => toast.success("Operation succeeded!")}>Success</Button>
      <Button onClick={() => toast.error("Something went wrong, please retry")}>Error</Button>
      <Button onClick={() => toast.warning("Heads up, this is a warning")}>Warning</Button>
      <Button onClick={() => toast.info("This is an informational message")}>Info</Button>
    </div>
  );
}
```

## API

Toast 通过命令式方法调用，无需手动渲染组件。

### 方法

四个提示方法均返回**关闭函数**，调用即可手动关掉该条提示。

| 方法 | 说明 | 参数 | 返回值 |
|------|------|------|--------|
| `toast.info(message)` | 信息提示 | `string \| ToastConfig` | `() => void` |
| `toast.success(message)` | 成功提示 | `string \| ToastConfig` | `() => void` |
| `toast.warning(message)` | 警告提示 | `string \| ToastConfig` | `() => void` |
| `toast.error(message)` | 错误提示 | `string \| ToastConfig` | `() => void` |
| `toast.destroy()` | 销毁所有提示 | - | `void` |
| `toast.config(options)` | 设置全局默认项 | `ToastGlobalConfig` | `void` |

设 `duration: 0` 的常驻提示不会自动消失，也不随发起页卸载而消失，**必须持有返回的关闭函数并主动调用**：

```tsx
const close = toast.info({ content: "正在同步…", duration: 0 });
// 时机合适时
close();
```

### ToastConfig

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `content` | 提示内容 | `ReactNode` | - |
| `icon` | 自定义图标，替换默认类型图标；传 `null` 不显示图标 | `ReactNode \| null` | 按类型取 |
| `duration` | 自动关闭延时（ms），`0` 为不自动关闭 | `number` | `3000` |
| `closable` | 是否显示关闭按钮 | `boolean` | `false` |
| `onClose` | 关闭时回调 | `() => void` | - |
| `key` | 唯一标识，相同 key 会更新已有提示 | `string` | - |
| `className` | 自定义类名 | `string` | - |
| `action` | 文案末尾的操作按钮，样式固定，点击后提示关闭 | `ToastAction` | - |

### ToastAction

点击后提示关闭，只执行一个动作，先后顺序因渲染方而异：

- 本地渲染：`command` 不生效，执行 `onClick`，没有则在新窗口打开 `href`
- 交给客户端渲染：客户端认识的 `command` 由客户端执行，不依赖发起页存活；否则打开 `href`；最后才回传发起页执行 `onClick`，发起页已卸载则不执行

三者都不可用时不显示按钮。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `label` | 按钮文案（纯文本） | `string` | - |
| `onClick` | 点击回调 | `() => void` | - |
| `href` | 点击打开的链接，仅 http(s) 绝对地址，其它值（含相对路径）视为未传；站内跳转用 `onClick` | `string` | - |
| `command` | 宿主命令，本地渲染时须同时提供 `onClick` 或 `href` 兜底 | `ToastActionCommand` | - |

```tsx
toast.warning({
  content: "Feature unavailable",
  action: {
    label: "Contact us",
    command: { name: "experience:open-retention" },
    onClick: () => openContactDialog(),
  },
});
```

### ToastGlobalConfig

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `maxCount` | 同时显示的最大提示数 | `number` | - |
| `duration` | 默认自动关闭延时（ms） | `number` | `3000` |
| `top` | 距顶部距离（px） | `number` | - |
| `getContainer` | 自定义挂载容器 | `() => HTMLElement` | - |
