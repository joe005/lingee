# Pagination 分页

当数据量较大时，使用分页拆分数据，方便用户快速定位。

- 导入：`import { Pagination } from "lingee-ui";`
- 可用类型：`PaginationProps`, `PaginationVariant`

## 最小示例

```tsx
import { useState } from "react";
import { Pagination } from "lingee-ui";

export default function BasicDemo() {
  const [current, setCurrent] = useState(1);

  return (
    <Pagination
      total={100}
      current={current}
      pageSize={10}
      showTotal
      onChange={(page) => setCurrent(page)}
    />
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `total` | 数据总条数 | `number` | `0` |
| `current` | 当前页码（受控） | `number` | - |
| `defaultCurrent` | 默认页码 | `number` | `1` |
| `pageSize` | 每页条数 | `number` | `20` |
| `onChange` | 页码变化回调 | `(page: number, pageSize: number) => void` | - |
| `showTotal` | 是否显示总条数 | `boolean` | `false` |
| `showSizeChanger` | 是否显示每页条数切换 | `boolean` | `false` |
| `showQuickJumper` | 是否显示快速跳转 | `boolean` | `false` |
| `variant` | 样式变体 | `"simple" \| "bordered" \| "borderless"` | `"bordered"` |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `align` | 水平对齐方式 | `"start" \| "center" \| "end"` | - |
| `defaultPageSize` | 非受控默认每页条数 | `number` | - |
| `pageSizeOptions` | 每页条数下拉选项 | `number[]` | - |
| `hideOnSinglePage` | 仅一页时是否隐藏整个分页器 | `boolean` | `false` |
| `onPageSizeChange` | 每页条数变化回调 | `(current: number, size: number) => void` | - |
