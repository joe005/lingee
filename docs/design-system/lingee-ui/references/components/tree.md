# Tree 树形控件

用于展示层级结构数据，支持勾选、拖拽排序、异步加载与虚拟滚动。

- 导入：`import { Tree } from "lingee-ui";`
- 按需导入：`import { Tree } from "lingee-ui/tree";`
- 可用类型：`TreeProps`, `TreeNodeData`, `TreeNodeState`, `TreeSize`, `TreeIndentGuide`, `TreeFieldNames`, `TreeCheckInfo`, `TreeSelectInfo`, `TreeExpandInfo`, `TreeDropInfo`, `TreeAllowDropOptions`, `TreeExpandAction`, `TreeNodeTag`, `TreeNodeAction`, `TreeNodeExtra`, `TreeNodeExtraRenderContext`, `TreeNodeItemPresentation`

## 最小示例

```tsx
import { Tree } from "lingee-ui";
import type { TreeNodeData } from "lingee-ui";

const treeData: TreeNodeData[] = [
  {
    key: "finance",
    title: "Finance Analysis",
    children: [
      { key: "finance-annual", title: "Annual Report" },
      { key: "finance-budget", title: "Budget Execution" },
      { key: "finance-cost", title: "Cost Breakdown" },
    ],
  },
  {
    key: "sales",
    title: "Sales Analysis",
    children: [
      { key: "sales-review", title: "Performance Review" },
      {
        key: "sales-region",
        title: "Regional Breakdown",
        children: [
          { key: "sales-region-north", title: "North Region" },
          { key: "sales-region-south", title: "South Region" },
        ],
      },
    ],
  },
  { key: "customer", title: "Customer Satisfaction" },
];

export default function BasicDemo() {
  return (
    <div style={{ width: 280 }}>
      <Tree
        treeData={treeData}
        defaultExpandedKeys={["finance", "sales"]}
        defaultSelectedKeys={["finance-budget"]}
      />
    </div>
  );
}
```

## API

### Tree

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `treeData` | 节点数据 | `TreeNodeData[]` | - |
| `fieldNames` | 字段名映射，用于适配非标准数据结构 | `{ key?, title?, children? }` | - |
| `size` | 行高尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `indentGuide` | 缩进引导线形态 | `"none" \| "line"` | `"line"` |
| `expandedKeys` | 展开的节点 key（受控） | `Key[]` | - |
| `defaultExpandedKeys` | 默认展开的节点 key | `Key[]` | - |
| `defaultExpandAll` | 默认展开全部节点 | `boolean` | `false` |
| `autoExpandParent` | 展开子节点时自动展开其父节点 | `boolean` | `false` |
| `expandAction` | 触发展开的交互方式 | `false \| "click" \| "doubleClick"` | `"click"` |
| `onExpand` | 展开状态变化回调 | `(keys, info) => void` | - |
| `selectable` | 是否可选中 | `boolean` | `true` |
| `multiple` | 是否支持多选 | `boolean` | `false` |
| `selectedKeys` | 选中的节点 key（受控） | `Key[]` | - |
| `defaultSelectedKeys` | 默认选中的节点 key | `Key[]` | - |
| `onSelect` | 选中状态变化回调 | `(keys, info) => void` | - |
| `checkable` | 是否显示勾选框 | `boolean` | `false` |
| `checkStrictly` | 父子节点勾选状态不再联动 | `boolean` | `false` |
| `checkedKeys` | 勾选的节点 key（受控） | `Key[] \| { checked, halfChecked }` | - |
| `defaultCheckedKeys` | 默认勾选的节点 key | `Key[]` | - |
| `onCheck` | 勾选状态变化回调 | `(keys, info) => void` | - |
| `showIcon` | 是否显示节点图标 | `boolean` | `false` |
| `icon` | 全局节点图标，函数形式可按展开态切换 | `ReactNode \| ((node, state: { expanded, isLeaf }) => ReactNode)` | - |
| `switcherIcon` | 自定义展开箭头，函数形式可按展开态切换 | `ReactNode \| ((state: { expanded, isLeaf }) => ReactNode)` | - |
| `titleRender` | 自定义单行内容 | `(node) => ReactNode` | - |
| `loadData` | 异步加载子节点 | `(node) => Promise<unknown>` | - |
| `loadedKeys` | 已加载完成的节点 key | `Key[]` | - |
| `draggable` | 是否可拖拽排序 | `boolean \| ((node) => boolean)` | `false` |
| `allowDrop` | 校验能否放置到目标位置 | `(options) => boolean` | - |
| `onDrop` | 拖拽放置回调 | `(info) => void` | - |
| `height` | 可视区高度，设置后启用虚拟滚动 | `number` | - |
| `itemHeight` | 虚拟滚动的单项高度 | `number` | 按 `size` 推导 |
| `virtual` | 关闭虚拟滚动 | `boolean` | - |
| `disabled` | 整体禁用 | `boolean` | `false` |
| `loading` | 加载状态，展示遮罩 | `boolean` | `false` |
| `empty` | 无数据时的展示内容 | `ReactNode` | `<Empty />` |
| `animated` | 展开 / 折叠是否启用高度过渡动效（虚拟滚动下无效） | `boolean` | `true` |
| `onRightClick` | 节点右键回调 | `(info) => void` | - |

### TreeNodeData

| 属性 | 说明 | 类型 |
|------|------|------|
| `key` | 节点唯一标识 | `Key` |
| `title` | 节点标题 | `ReactNode` |
| `children` | 子节点 | `TreeNodeData[]` |
| `icon` | 节点前置图标，覆盖 Tree 上的全局 `icon` | `ReactNode` |
| `disabled` | 是否禁用 | `boolean` |
| `disableCheckbox` | 是否禁用勾选框 | `boolean` |
| `checkable` | 是否可勾选 | `boolean` |
| `isLeaf` | 是否强制视作叶子节点 | `boolean` |
| `selectable` | 是否可选中 | `boolean` |
| `className` | 节点行的额外 className | `string` |
| `style` | 节点行的行内样式 | `CSSProperties` |
| `treeItem` | 节点附加内容：状态标签、尾部内容与标准操作 | `TreeNodeItemPresentation` |

### TreeNodeItemPresentation

| 属性 | 说明 | 类型 |
|------|------|------|
| `tag` | 紧随标题的状态标签 | `TreeNodeTag` |
| `action` | 尾部标准图标操作，点击与拖拽不会作用到节点上，随 Tree / 节点禁用 | `TreeNodeAction` |
| `extra` | 额外尾部内容；回调形式接收 `{ node, disabled }` | `ReactNode \| ((context: { node, disabled }) => ReactNode)` |

### TreeNodeTag

| 属性 | 说明 | 类型 |
|------|------|------|
| `content` | 标签内容 | `ReactNode` |
| `color` | Tag 预设语义色，默认 `"primary"` | `TagPresetColor` |

### TreeNodeAction

| 属性 | 说明 | 类型 |
|------|------|------|
| `icon` | 图标内容 | `ReactNode` |
| `ariaLabel` | 无障碍名称，也是默认 Tooltip 文案 | `string` |
| `tooltip` | 自定义 Tooltip 文案，缺省时使用 `ariaLabel` | `string` |
| `disabled` | 是否禁用；Tree 或节点禁用时同样禁用 | `boolean` |
| `onClick` | 点击回调，参数为当前节点与按钮点击事件 | `(node, event) => void` |

## 注意事项

- 组件不持有 `treeData`，异步加载与拖拽排序均需消费方自行更新数据
- 节点内部结构由底层 `@rc-component/tree` 生成，类名为 `lg-tree-treenode`、`lg-tree-switcher` 等单横线形式，覆盖样式时需按此书写
- `title` 为函数时底层直接调用它渲染标题、不经过 `titleRender`，该节点的 `treeItem` 不生效
- `treeItem.extra` 中的自定义可交互内容应使用回调形式读取 `disabled`，并自行传给内部控件
- 虚拟滚动开启后行高必须固定，`treeItem.tag` 使用紧凑的 `Tag size="sm"`；`titleRender` 中不要渲染高度不定的内容
