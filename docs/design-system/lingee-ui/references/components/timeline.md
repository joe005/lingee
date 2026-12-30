# Timeline 时间轴

纵向展示按时间或流程先后排列的一组节点，可配合卡片承载节点详情。

- 导入：`import { Timeline, TimelineCard } from "lingee-ui";`
- 可用类型：`TimelineProps`, `TimelineItem`, `TimelineStatus`, `TimelineCardProps`, `TimelineCardStatus`

## 最小示例

```tsx
import { Timeline } from "lingee-ui";

const items = [
  { key: "1", time: "09:00", content: "Item 1" },
  { key: "2", time: "11:00", content: "Item 2" },
  { key: "3", time: "12:40", content: "Item 3" },
  { key: "4", time: "14:00", content: "Item 4" },
];

export default function BasicDemo() {
  return <Timeline items={items} />;
}
```

## API

### Timeline

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `items` | 节点数据 | `TimelineItem[]` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### TimelineItem

继承 `HTMLAttributes<HTMLLIElement>`（`content`、`color` 除外）。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `key` | 唯一标识，缺省用索引 | `Key` | - |
| `time` | 节点左侧的时间或标签，右对齐 | `ReactNode` | - |
| `content` | 节点内容 | `ReactNode` | - |
| `status` | 节点状态，决定圆点颜色 | `"default" \| "processing" \| "completed" \| "unfinished" \| "disabled"` | `"default"` |
| `color` | 自定义圆点颜色，优先于 `status` | `string` | - |
| `filled` | 是否实心圆点 | `boolean` | `false` |

### TimelineCard

即 `Timeline.Card`，继承 `HTMLAttributes<HTMLDivElement>`（`title` 除外）。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `time` | 卡片顶部的时间段 | `ReactNode` | - |
| `extra` | 右上角内容，有 `time` 时与它同行，否则放在标题行末尾 | `ReactNode` | - |
| `title` | 标题 | `ReactNode` | - |
| `titleLines` | 标题最多显示的行数，超出省略 | `number` | `1` |
| `tag` | 紧跟标题的标签 | `ReactNode` | - |
| `description` | 描述 | `ReactNode` | - |
| `descriptionLines` | 描述最多显示的行数，超出省略 | `number` | `2` |
| `footer` | 底部内容，如操作或附加信息 | `ReactNode` | - |
| `status` | 卡片状态 | `"default" \| "processing" \| "completed"` | `"default"` |
| `hoverable` | 悬停时高亮背景 | `boolean` | `false` |

### CSS 变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `--_timeline-dot-size` | 圆点直径 | `10px` |
| `--_timeline-rail-color` | 连接线颜色 | `var(--lg-timeline-border-color-line)` |
| `--_timeline-tail-width` | 连接线宽度 | `2px` |
| `--_timeline-line-height` | 时间与内容首行的行高，圆点按它垂直居中 | `22px` |
| `--_timeline-head-offset` | 内容首行距节点顶部的距离，需带单位；内容是卡片时自动取 `16px` | `0px` |
| `--_timeline-time-width` | 时间列宽度 | `72px` |
| `--_timeline-gap` | 节点间距 | `var(--lg-spacing-small)` |
