# Select 选择器

下拉选择器，支持单选、多选、搜索和远程加载。

- 导入：`import { Select } from "lingee-ui";`
- 可用类型：`SelectProps`, `SelectOption`, `SelectOptionGroup`, `SelectSize`, `SelectMode`, `SelectDropdownProps`

## 最小示例

```tsx
import { useState } from "react";
import { Select } from "lingee-ui";

export default function BasicDemo() {
  const [value, setValue] = useState<string>("");

  return (
    <Select
      options={[
        { label: "View only", value: "view" },
        { label: "Can edit", value: "edit" },
        { label: "Admin", value: "admin" },
      ]}
      value={value}
      onChange={(v) => setValue(v as string)}
      placeholder="Select a permission"
    />
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `options` | 选项数据，单项结构见 SelectOption | `SelectOption<T>[]` | `[]` |
| `value` | 当前选中值 | `T \| T[]` | - |
| `onChange` | 选中值变化回调，第二个参数为选中项（多选时为数组） | `(value: T \| T[], option: SelectOption<T> \| SelectOption<T>[]) => void` | - |
| `placeholder` | 占位文本 | `string` | - |
| `showSearch` | 是否支持搜索 | `boolean` | `false` |
| `filterOption` | 本地过滤函数；设为 `false` 关闭本地过滤，配合 `onSearch` 远程搜索 | `false \| ((inputValue: string, option: SelectOption<T>) => boolean)` | 按 `label` 文本包含匹配，不区分大小写 |
| `onSearch` | 搜索回调 | `(keyword: string) => void` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |
| `error` | 是否错误态 | `boolean` | `false` |
| `mode` | 选择模式 | `"single" \| "multiple"` | `"single"` |
| `allowClear` | 是否可清空 | `boolean` | `false` |
| `loading` | 是否加载中 | `boolean` | `false` |
| `loadError` | 是否加载失败 | `boolean` | `false` |
| `onRetry` | 加载失败后的重试回调。传入后失败缺省态可点击并追加「重试」 | `() => void` | - |
| `size` | 尺寸 | `"sm" \| "md" \| "lg"` | `"md"` |
| `suffixIcon` | 后缀图标 | `ReactNode` | - |
| `maxTagCount` | 多选模式最多显示 Tag 数 | `number` | - |
| `dropdown` | 下拉面板配置，字段见 SelectDropdownProps | `SelectDropdownProps` | - |
| `defaultValue` | 非受控默认值 | `T \| T[]` | - |
| `onDropdownVisibleChange` | 下拉展开/收起回调 | `(open: boolean) => void` | - |
| `labelRender` | 自定义选中值在触发器中的渲染。用于下拉面板展示丰富内容（如头像+名字+工号）、触发器只显示简短文本的场景 | `(value: T, option?: SelectOption<T>) => ReactNode` | 渲染 `option.label` |

### SelectOption

`options` 的单项结构。`label` 为 ReactNode 时，用 `labelRender` 让触发器只显示短文本；开启搜索时须传 `filterOption` 按纯文本匹配，默认过滤会把 ReactNode 转成 `[object Object]`。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `value` | 选项值，同一列表内需唯一 | `T` | - |
| `label` | 选项内容，在下拉面板中原样渲染，支持 ReactNode | `ReactNode` | - |
| `textLabel` | 纯文本标签，展开搜索时作为当前值的占位文本；不传时依次取 `labelRender` 的字符串返回值、字符串 `label` | `string` | - |
| `disabled` | 是否禁用 | `boolean` | `false` |

### SelectDropdownProps

`dropdown` 的字段。`render` 的参数 `menu` 为默认面板内容（选项列表，或加载中 / 加载失败 / 无结果缺省态），可在其前后追加头部、底部；不放回 `menu` 即整块替换面板，但 Select 没有受控 `open`，自定义内容无法主动收起面板。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `render` | 自定义面板内容，返回值作为面板渲染 | `(menu: ReactNode) => ReactNode` | - |
| `notFoundContent` | 选项为空（含搜索无结果）时展示的内容 | `ReactNode` | 「搜索无结果」缺省态 |
| `width` | 面板宽度（px），`"auto"` 时按内容自适应 | `number \| "auto"` | 与触发器同宽 |
| `maxHeight` | 选项列表最大高度（px），同时受视口可用高度限制；`render` 追加的内容不计入 | `number` | `346` |
| `onScroll` | 选项列表滚动回调。⚠️ 当前绑定在不滚动的内层元素上，不会触发，暂不能用于滚动加载 | `(e: UIEvent<HTMLDivElement>) => void` | - |
| `className` | 下拉浮层的自定义类名 | `string` | - |
| `side` | 期望弹出方向，空间不足时可能自动翻转 | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `align` | 沿弹出方向的对齐方式 | `"start" \| "center" \| "end"` | `"start"` |
| `sideOffset` | 浮层与触发器的间距（px） | `number` | `4` |
| `alignOffset` | 沿对齐轴的偏移（px） | `number` | `0` |
| `collisionPadding` | 与碰撞边界的最小距离（px） | `number` | `8` |
| `container` | Portal 挂载容器，传 `null` 时就地渲染 | `HTMLElement \| null` | `document.body` |
