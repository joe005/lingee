# Dialog 弹出窗

模态对话框，用于需要用户确认或填写信息的场景。支持声明式和命令式两种调用方式。

- 导入：`import { Dialog, HostModalPage, isInHostModal, getHostModalParams, notifyHostModalReady, closeHostModal } from "lingee-ui";`
- 可用类型：`DialogProps`, `DialogConfirmOptions`, `DialogHostModal`, `DialogHostWindow`, `HostModalPageProps`

## 最小示例

```tsx
import { useState } from "react";
import { Dialog, Button } from "lingee-ui";

export default function BasicDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Dialog title"
        okText="OK"
        cancelText="Cancel"
        onOk={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      >
        <p style={{ padding: "0 20px", color: "var(--lg-g-fg-color-black-muted)" }}>
          This is the dialog content area. You can put anything here.
        </p>
      </Dialog>
    </>
  );
}
```

## API

### Dialog

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `open` | 是否打开 | `boolean` | - |
| `onOpenChange` | 打开状态变化回调（关闭时 `false`） | `(open: boolean) => void` | - |
| `title` | 标题 | `ReactNode` | - |
| `extra` | 标题栏右侧额外内容 | `ReactNode` | - |
| `children` | 内容区域 | `ReactNode` | - |
| `width` | 宽度 | `number \| string` | `460` |
| `height` | 面板总高 | `number \| string` | 自适应内容 |
| `maxHeight` | 面板总高上限 | `number \| string` | `640` |
| `autoHeight` | body 高度跟随内容，面板上限改由 `maxHeight` 给出 | `boolean` | `false` |
| `closable` | 是否显示关闭按钮 | `boolean` | `true` |
| `footer` | 底部操作区，传 `ReactNode` 完全自定义；传 `null` 隐藏 | `ReactNode` | - |
| `okText` | 确认按钮文本（传入后自动渲染 footer，与 `footer` 互斥） | `string` | - |
| `cancelText` | 取消按钮文本 | `string` | - |
| `onOk` | 确认回调，返回 Promise 时按钮显示 loading | `() => void \| Promise<void>` | - |
| `onCancel` | 取消回调 | `() => void` | - |
| `okDanger` | 确认按钮是否为危险样式 | `boolean` | `false` |
| `okProps` | 确认按钮额外属性（`disabled` / `loading` / `size` 等） | `DialogButtonProps` | - |
| `cancelProps` | 取消按钮额外属性 | `DialogButtonProps` | - |
| `modal` | 是否为模态，`true` 时点击遮罩**不**关闭 | `boolean` | `false` |
| `mask` | 是否显示遮罩层 | `boolean` | `true` |
| `maskClassName` | 遮罩层自定义类名，仅 `mask=true` 时生效 | `string` | - |
| `draggable` | 是否可拖动面板。拖拽区默认是标题栏，没有标题栏时给 children 里的元素加 `data-lg-dialog-drag-handle`，详见「可拖拽」 | `boolean` | `false` |
| `destroyOnHidden` | 关闭后是否销毁子节点 | `boolean` | `true` |
| `zIndex` | 遮罩层层级，内容层自动加 1；优先于 Provider 基线 | `number` | `LingeeProvider.dialog.zIndex` |
| `hostModal` | 宿主承载配置，见下方说明 | `DialogHostModal` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

`Dialog` **没有 `description` 属性**，说明文案直接写在 `children` 里。`description` 只属于 `Dialog.confirm(options)`。

### Dialog.confirm(options)

类型为 `DialogConfirmOptions`，**继承 `Omit<DialogProps, "open" | "onOpenChange" | "children" | "draggable">`** ——
上面 Dialog 表里除这四项外的属性都可用（`width` / `footer` / `okProps` / `modal` / `hostModal` 等）。
以下是 confirm 独有或默认值不同的字段：

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 标题 | `ReactNode` | - |
| `description` | 描述文案（使用默认布局时展示） | `ReactNode` | - |
| `icon` | 标题前的图标（使用默认布局时展示） | `ReactNode` | - |
| `content` | 自定义内容，传入后 `title` / `description` / `icon` 均不生效 | `ReactNode` | - |
| `contentRender` | 动态内容渲染函数，参数含 `setOkDisabled` 可动态控制确认按钮 | `(props: ConfirmRenderProps) => ReactNode` | - |
| `okText` | 确认按钮文本 | `string` | `"确定"` |
| `cancelText` | 取消按钮文本 | `string` | `"取消"` |
| `okDanger` | 确认按钮是否为危险样式 | `boolean` | `false` |
| `maskClosable` | 点击遮罩是否关闭（按取消结算），**三态**，见下方说明 | `boolean` | 各承载方现状不一 |
| `zIndex` | 本次确认框层级，优先于 Provider 基线 | `number` | `LingeeProvider.dialog.zIndex` |

返回 `Promise<boolean>`，确认为 `true`、取消为 `false`。

`maskClosable` 是三态字段，不传时各渲染方保持各自现状：本地渲染与浏览器内 webui 承载均为「点遮罩**不**关闭」，客户端原生确认框为「点遮罩关闭」。需要两端一致时显式传值。与 `modal` 同时出现时 `modal` 优先。

### Dialog.closeConfirm()

强制关闭确认弹窗的兜底 API：**当前显示的一项与队列中排队的全部**按 `false` 结算，与旧实现的无条件清场语义一致，不额外调用 `onCancel`。

之所以连排队项一起清掉：调用方的意图是「确保某个弹窗不在了」，而目标弹窗可能还排在队里没显示，只关当前一项会关掉前面那个无关弹窗、目标弹窗随后照样弹出。

需要精确关闭某一个弹窗时，不要依赖这个全局 API，改由调用方自己控制触发时机。

### HostModalPage

宿主弹窗的承载页外壳，与 `Dialog` 的 `hostModal` 配对使用。负责取参、上报就绪、回传结果与关窗。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `children` | 内容渲染函数，收到入参与 `close` | `(params, close) => ReactNode` | - |
| `fallback` | 无入参时的兜底（页面被直接访问） | `ReactNode` | `null` |
| `ready` | 内容是否就绪，`false` 时保留宿主 loading 占位 | `boolean` | `true` |
| `header` | 自绘头部，配合发起端 `hostModal.headless` | `(close) => ReactNode` | - |
| `closable` | 是否渲染内置关闭按钮（面板右上角） | `boolean` | 发起端开 `headless` 且未传 `header` 时 `true`，否则 `false` |
| `className` | 容器类名，用于控制内边距等业务样式 | `string` | - |

`closable` 存在的原因：发起端开 `headless` 后宿主不再提供关闭入口，而设计稿常把关闭按钮画在内容区右上角、并不需要一整个自绘头部。内置按钮复用 `.lg-dialog__close` 取样式，因此同一份内容组件在本地 `Dialog` 与宿主承载两种形态下按钮位置一致，业务侧不必写两套。

默认值按「宿主有没有提供关闭入口」自动判定，业务通常无需传值：

- 发起端开了 `headless` → 宿主不画标题栏与关闭按钮，本组件补上；
- 发起端未开 `headless` → 宿主标题栏自带关闭按钮，不再叠加；
- 传了 `header` → 自绘头部通常已含关闭入口，同样不叠加，确有需要可显式传 `true`。

`headless` 状态由发起端经承载页路由的内部 query 参数传来（`Dialog` 的 `hostModal.headless` 自动挂上）。两条承载通道的取参协议只回业务入参、不带外壳信息，承载页无从自行判断，故走 URL 捎带。该参数属实现细节，业务不应读写。

按钮在承载页内为 `fixed` 定位 —— 承载页容器自身可滚动，`absolute` 会让按钮随内容滚出视口，而承载页的视口就是弹窗面板，`fixed` 与「面板右上角」等价。

### DialogHostWindow

`hostModal.window` 的类型，用法见「客户端独立窗口」。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `position` | 首次出现的位置，相对客户端主窗口 | `"center" \| "top-left" \| "top-right" \| "bottom-left" \| "bottom-right"` | `"center"` |
| `alwaysOnTop` | 是否置顶在其它应用之上 | `boolean` | `false` |
| `resizable` | 是否可调整窗口大小 | `boolean` | `false` |

传了 `window` 只认独立窗口：客户端没有该能力（旧版客户端、浏览器、被 iframe 嵌入）时本地渲染 `children`，不退回居中带遮罩的宿主弹窗。窗口宽度取 `width`（须为数字），内容区高度取 `contentHeight`，未传时取面板总高减去 68px；窗口自带标题条与关闭入口，`headless` 不生效。

### 面板高度与视口

`height` 与 `maxHeight` 都是**面板总高**（含 68px 标题栏），不是内容区高度。

面板始终不会超出视口：无论 `height` / `maxHeight` 给到多大，实际高度都会被 `min(上限, 100dvh - 32px)` 压回，超出部分由 body 内部滚动消化。因此浏览器窗口拉小后，标题栏与关闭按钮不会被挤到视口外。

这道兜底**不能靠内联样式绕过**。若通过 `style={{ maxHeight }}` 自行设限，内联优先级会盖掉它，面板重新可能溢出视口 —— 需要更小的上限时请用 `maxHeight` 配合 `autoHeight`，不要写内联 `max-height`。

`autoHeight` 的 `maxHeight` 经 CSS 变量 `--lg-dialog-max-height` 传递，正是为了让样式表仍能与视口取 `min`。

### 宿主代理的兜底超时

在客户端 webview 或被 iframe 嵌套的环境中，确认框会交由宿主渲染。若宿主受理后未回传结果（页面跳转、iframe 被卸载等），该次调用会在 5 分钟后按取消结算并放行队列，避免后续所有确认框失效。正常人工操作不会命中该超时。
