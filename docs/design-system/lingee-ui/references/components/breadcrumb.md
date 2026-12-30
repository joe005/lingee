# Breadcrumb 面包屑

显示当前页面在系统层级结构中的位置，并提供返回之前层级的导航。

- 导入：`import { Breadcrumb } from "lingee-ui";`
- 可用类型：`BreadcrumbProps`, `BreadcrumbItem`, `BreadcrumbSize`, `BreadcrumbOverflow`, `BreadcrumbScrollOptions`

## 最小示例

```tsx
import { Breadcrumb } from "lingee-ui";
import { House } from "lingee-icon";

/**
 * Breadcrumb 基础用法
 *
 * 最后一项为当前页，自动加粗且不可点击。其余项传 onClick 做路由跳转
 * （示例内为空实现），需要整页导航时改传 href。
 */
export default function BasicDemo() {
  return (
    <Breadcrumb
      items={[
        { key: "home", label: "Home", icon: <House />, onClick: () => {} },
        { key: "list", label: "List", onClick: () => {} },
        { key: "detail", label: "Detail" },
      ]}
    />
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `items` | 面包屑数据，最后一项视为当前页 | `BreadcrumbItem[]` | - |
| `separator` | 自定义分隔符 | `ReactNode` | `md` 斜杠 / `sm` 尖括号 |
| `size` | 尺寸 | `"sm" \| "md"` | `"md"` |
| `maxItems` | 可见单元数上限，超出则折叠中间项；`overflow="scroll"` 下不生效 | `number` | - |
| `itemMaxWidth` | 单项文字最大宽度（px），超出显示省略号；`overflow="scroll"` 下不生效 | `number` | - |
| `overflow` | 宽度不足时的处理策略：`ellipsis` 收缩省略、`scroll` 横向滚动 | `"ellipsis" \| "scroll"` | `"ellipsis"` |
| `scrollOptions` | 滚动细节配置，仅 `overflow="scroll"` 生效 | `BreadcrumbScrollOptions` | - |
| `onBack` | 传入后显示返回箭头，点击触发 | `() => void` | - |
| `children` | 自定义内容（替代 items，`overflow` 同样不生效） | `ReactNode` | - |
| `aria-label` | 导航区域的无障碍标签 | `string` | 语言包文案 |

### BreadcrumbItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `key` | 唯一标识 | `string` | - |
| `label` | 文字内容 | `ReactNode` | - |
| `icon` | 前置图标 | `ReactNode` | - |
| `href` | 链接地址，渲染为 `<a>` 并整页导航 | `string` | - |
| `onClick` | 点击回调，渲染为 `<button>`；该项被折叠进下拉菜单后触发时不携带事件对象 | `(event?: MouseEvent) => void` | - |
| `disabled` | 禁用，不可点击也不触发回调 | `boolean` | `false` |

### BreadcrumbScrollOptions

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `arrows` | 箭头显示策略：`true` 溢出即显示、`"hover"` 悬浮或键盘聚焦时显示、`false` 不显示 | `boolean \| "hover"` | `true` |
| `step` | 点击箭头单次滚动距离（px） | `number` | `200` |
| `fade` | 是否显示边缘渐隐 | `boolean` | `true` |
