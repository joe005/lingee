# Table 表格

用于展示行列数据的表格组件，支持排序、行选择、加载态等。

- 导入：`import { Table } from "lingee-ui";`
- 可用类型：`TableProps`, `TableColumnType`, `TableRowSelection`, `TableSize`, `TableSorterState`, `TableStatusType`, `TableStatusText`, `TableComponents`

## 最小示例

```tsx
import { Table } from "lingee-ui";

const columns = [
  { title: "Name", dataIndex: "name", key: "name" },
  { title: "Age", dataIndex: "age", key: "age" },
  { title: "Department", dataIndex: "department", key: "department" },
];

const dataSource = [
  { key: "1", name: "Alice Chen", age: 28, department: "Engineering" },
  { key: "2", name: "Bob Liu", age: 32, department: "Product" },
  { key: "3", name: "Carol Wang", age: 25, department: "Design" },
];

export default function BasicDemo() {
  return <Table columns={columns} dataSource={dataSource} />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `columns` | 列定义 | `Array<{ title, dataIndex, key, render?, width?, align?, fixed?, sorter? }>` | - |
| `dataSource` | 数据源 | `Array<Record<string, any>>` | `[]` |
| `loading` | 加载中。无数据时表体展示加载缺省态，已有数据时展示遮罩 | `boolean` | `false` |
| `loadError` | 加载失败，表体展示失败缺省态。优先级低于 `loading` | `boolean` | `false` |
| `onRetry` | 失败缺省态的重试回调，传入后缺省态可点击 | `() => void` | - |
| `statusText` | 覆盖三态缺省文案 | `{ loading?, empty?, error? }` | - |
| `rowKey` | 行唯一标识字段 | `string \| ((record) => string)` | `"key"` |
| `rowSelection` | 行选择配置 | `{ selectedRowKeys, onChange }` | - |
| `onRow` | 行事件 | `(record, index) => HTMLAttributes` | - |
| `size` | 尺寸 | `"default" \| "large"` | `"default"` |
| `bordered` | 是否显示边框 | `boolean` | `false` |
| `striped` | 是否显示斑马纹 | `boolean` | `false` |
| `hoverable` | 是否行悬浮高亮 | `boolean` | `true` |
| `components` | 替换表格内部元素的渲染组件，需保持引用稳定 | `TableComponents` | - |
| `scroll` | 滚动设置 | `{ x?: number, y?: number }` | - |
| `showHeader` | 是否显示表头 | `boolean` | `true` |
| `title` | 表格标题 | `ReactNode \| (() => ReactNode)` | - |
| `footer` | 表格底部 | `ReactNode \| (() => ReactNode)` | - |
| `empty` | 自定义空态内容，覆盖内置空缺省态 | `ReactNode` | - |
| `errorContent` | 自定义失败内容，覆盖内置失败缺省态 | `ReactNode` | - |
| `onSortChange` | 排序变化回调 | `(sorter: TableSorterState) => void` | - |
