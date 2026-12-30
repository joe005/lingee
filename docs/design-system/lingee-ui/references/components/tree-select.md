# TreeSelect 树选择

下拉面板中以树形结构选择单个节点。

- 导入：`import { TreeSelect } from "lingee-ui";`
- 可用类型：`TreeSelectProps`, `TreeSelectNode`, `TreeSelectSize`, `TreeSelectDropdownProps`

## 最小示例

```tsx
import { useState } from "react";
import { TreeSelect } from "lingee-ui";
import type { TreeSelectNode } from "lingee-ui";

const treeData: TreeSelectNode[] = [
  {
    value: "folder-1",
    title: "Folder 1",
    children: [
      { value: "folder-1-1", title: "Folder 1-1" },
      { value: "folder-1-2", title: "Folder 1-2" },
    ],
  },
  {
    value: "folder-2",
    title: "Folder 2",
    children: [{ value: "folder-2-1", title: "Folder 2-1" }],
  },
];

export default function BasicDemo() {
  const [value, setValue] = useState<string>();

  return (
    <div style={{ width: 280 }}>
      <TreeSelect
        treeData={treeData}
        value={value}
        onChange={setValue}
        placeholder="Select a folder"
        defaultExpandAll
        allowClear
      />
    </div>
  );
}
```

## API

### TreeSelect

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `treeData` | 树形数据 | `TreeSelectNode[]` | - |
| `value` | 当前选中值（受控），显式传 `undefined` 也视为受控的空值 | `string` | - |
| `defaultValue` | 默认选中值（非受控） | `string` | - |
| `onChange` | 选中或清空时回调，清空时两个参数均为 `undefined` | `(value: string \| undefined, node: TreeSelectNode \| undefined) => void` | - |
| `placeholder` | 占位文本 | `string` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `error` | 是否错误态 | `boolean` | `false` |
| `allowClear` | 是否可清空 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `defaultExpandAll` | 是否默认展开全部节点 | `boolean` | `false` |
| `notFoundContent` | 无数据时面板中展示的内容 | `ReactNode` | 「暂无数据」缺省态 |
| `dropdown` | 下拉面板配置，字段见 TreeSelectDropdownProps | `TreeSelectDropdownProps` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### TreeSelectNode

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 节点值，同一棵树内需唯一 | `string` | - |
| `title` | 节点标题，选中后同时作为触发器中的文本 | `ReactNode` | - |
| `children` | 子节点 | `TreeSelectNode[]` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |

### TreeSelectDropdownProps

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `maxHeight` | 面板最大高度（px），超出时滚动 | `number` | `346` |
| `width` | 面板宽度（px），`"auto"` 时按内容自适应 | `number \| "auto"` | 与触发器同宽 |
| `className` | 下拉浮层的自定义类名 | `string` | - |
| `container` | Portal 挂载容器，传 `null` 时就地渲染 | `HTMLElement \| null` | `document.body` |
