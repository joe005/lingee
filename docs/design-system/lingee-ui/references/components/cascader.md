# Cascader 级联选择

逐级展开的多列菜单，用于选择省市区等层级路径。

- 导入：`import { Cascader } from "lingee-ui";`
- 可用类型：`CascaderProps`, `CascaderOption`, `CascaderSize`, `CascaderDropdownProps`

## 最小示例

```tsx
import { useState } from "react";
import { Cascader } from "lingee-ui";
import type { CascaderOption } from "lingee-ui";

const options: CascaderOption[] = [
  {
    value: "a",
    label: "Level A",
    children: [
      {
        value: "a-1",
        label: "Level A-1",
        children: [
          { value: "a-1-1", label: "Level A-1-1" },
          { value: "a-1-2", label: "Level A-1-2" },
        ],
      },
      { value: "a-2", label: "Level A-2" },
    ],
  },
  {
    value: "b",
    label: "Level B",
    children: [{ value: "b-1", label: "Level B-1" }],
  },
];

export default function BasicDemo() {
  const [value, setValue] = useState<string[]>([]);

  return (
    <div style={{ width: 280 }}>
      <Cascader
        options={options}
        value={value}
        onChange={setValue}
        placeholder="Select a path"
        allowClear
      />
    </div>
  );
}
```

## API

### Cascader

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `options` | 级联数据 | `CascaderOption[]` | - |
| `value` | 当前选中路径（受控），显式传 `undefined` 也视为受控的空值 | `string[]` | - |
| `defaultValue` | 默认选中路径（非受控） | `string[]` | - |
| `onChange` | 选中叶子或清空时回调，清空时路径为空数组 | `(value: string[], selectedOptions: CascaderOption[]) => void` | - |
| `placeholder` | 占位文本 | `string` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `error` | 是否错误态 | `boolean` | `false` |
| `allowClear` | 是否可清空 | `boolean` | `false` |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `separator` | 触发器中各级文本的分隔符 | `string` | `" / "` |
| `notFoundContent` | 无数据时面板中展示的内容 | `ReactNode` | 「暂无数据」缺省态 |
| `dropdown` | 下拉面板配置，字段见 CascaderDropdownProps | `CascaderDropdownProps` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### CascaderOption

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 选项值，同一层级内需唯一 | `string` | - |
| `label` | 选项文本，选中后按层级拼接显示在触发器中 | `ReactNode` | - |
| `children` | 下一级选项 | `CascaderOption[]` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |

### CascaderDropdownProps

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `maxHeight` | 每列的最大高度（px），超出时该列滚动；同时不超出视口可用高度 | `number` | `346` |
| `className` | 下拉浮层的自定义类名 | `string` | - |
| `container` | Portal 挂载容器，传 `null` 时就地渲染；长文本的悬浮提示挂在同一容器 | `HTMLElement \| null` | `document.body` |

### CSS 变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `--lg-cascader-menu-max-width` | 每列的最大宽度，超出的文字省略 | `200px` |
