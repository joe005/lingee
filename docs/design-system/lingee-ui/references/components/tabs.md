# Tabs 页签

选项卡切换组件，支持多种风格变体和尺寸。

- 导入：`import { Tabs } from "lingee-ui";`
- 按需导入：`import { Tabs } from "lingee-ui/tabs";`
- 可用类型：`TabsProps`, `TabItem`, `TabsVariant`, `TabsSize`, `TabsOverflow`, `TabsScrollOptions`

## 最小示例

```tsx
import { Tabs } from "lingee-ui";

const items = [
  { key: "tab1", label: "Tab One" },
  { key: "tab2", label: "Tab Two" },
  { key: "tab3", label: "Tab Three" },
];

export default function BasicDemo() {
  return <Tabs items={items} defaultActiveKey="tab1" />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `items` | 标签项配置 | `TabItem[]` | - |
| `activeKey` | 当前激活 key（受控） | `string` | - |
| `defaultActiveKey` | 默认激活 key（非受控） | `string` | - |
| `onChange` | 切换回调 | `(key: string) => void` | - |
| `variant` | 风格变体 | `"segmented" \| "rounded" \| "solid" \| "outline" \| "underline"` | `"segmented"` |
| `size` | 尺寸 | `"sm" \| "md"` | `"md"` |
| `overflow` | 溢出策略 | `"none" \| "scroll" \| "wrap"` | `"none"` |
| `scrollOptions` | 滚动细节配置，仅 `overflow="scroll"` 生效 | `TabsScrollOptions` | - |
| `glassy` | 滑块玻璃高光效果 | `boolean` | `false` |
| `transparent` | 容器背景透明（去掉灰底） | `boolean` | `false` |
| `animated` | 是否开启内容切换动画 | `boolean` | `true` |
| `destroyInactivePanel` | 切走时是否销毁非活跃面板 | `boolean` | `false` |
| `wrap` | 已废弃，改用 `overflow="wrap"` | `boolean` | `false` |
| `scrollable` | 已废弃，改用 `overflow="scroll"` | `boolean` | `false` |

### TabsScrollOptions

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `arrows` | 箭头显示策略：`true` 溢出即显示、`"hover"` 悬浮或聚焦时显示、`false` 不显示 | `boolean \| "hover"` | `true` |
| `step` | 点击箭头单次滚动距离（px） | `number` | `200` |
| `fade` | 是否显示边缘渐隐遮罩 | `boolean` | `true` |
| `scrollIntoView` | 选中项变化时是否自动滚入可视区 | `boolean` | `true` |

传入字面量对象时建议用 `useMemo` 包裹或提到模块级，避免引用每次变化。

### TabItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `key` | 唯一标识 | `string` | - |
| `label` | 标签文本 | `ReactNode` | - |
| `children` | 面板内容 | `ReactNode` | - |
| `icon` | 图标 | `ReactNode` | - |
| `suffix` | 后缀（如徽标） | `ReactNode` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
