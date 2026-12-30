# Steps 步骤条

引导用户按照流程完成任务的导航条。

- 导入：`import { Steps } from "lingee-ui";`
- 可用类型：`StepsProps`, `StepItem`, `StepStatus`, `StepsSize`, `StepsTitlePlacement`

## 最小示例

```tsx
import { Steps } from "lingee-ui";

const items = [
  { title: "Select product" },
  { title: "Confirm order" },
  { title: "Payment" },
  { title: "Done" },
];

export default function BasicDemo() {
  return <Steps items={items} current={1} />;
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `current` | 当前步骤索引（从 0 开始） | `number` | `0` |
| `items` | 步骤配置 | `Array<{ title, description? }>` | - |
| `size` | 尺寸 | `"default" \| "small"` | `"default"` |
| `status` | 当前步骤状态 | `"process" \| "error"` | `"process"` |
| `titlePlacement` | 标题方向 | `"vertical" \| "horizontal"` | `"vertical"` |
| `initial` | 起始序号 | `number` | `0` |
| `onChange` | 步骤点击回调 | `(current: number) => void` | - |
