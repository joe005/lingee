# ScrollArea 自定义滚动区域

自定义样式的滚动容器组件，提供美观的滚动条体验。

- 导入：`import { ScrollArea, ScrollBar } from "lingee-ui";`
- 可用类型：`ScrollAreaProps`, `ScrollBarProps`

## 最小示例

```tsx
import { ScrollArea } from "lingee-ui";

const items = Array.from({ length: 50 }, (_, i) => `Item ${i + 1}`);

export default function BasicDemo() {
  return (
    <div style={{ width: 280, border: "1px solid var(--lg-g-border-color-black-muted)", borderRadius: 8 }}>
      <ScrollArea style={{ maxHeight: 300 }}>
        <div style={{ padding: 8 }}>
          {items.map((item) => (
            <div
              key={item}
              style={{
                padding: "8px 12px",
                borderBottom: "1px solid var(--lg-g-border-color-black-subtle)",
                fontSize: 14,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
```

## API

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `fill` | 撑满 flex / grid 容器分配到的高度，头尾固定布局必传 | `boolean` | `false` |
| `type` | 滚动条显示策略 | `"scroll" \| "hover" \| "auto" \| "always"` | `"scroll"` |
| `scrollbars` | 滚动条方向 | `"vertical" \| "horizontal" \| "both"` | `"vertical"` |
| `scrollbarSize` | 滚动条默认宽度（px） | `number` | `4` |
| `scrollbarHoverSize` | 滚动条悬浮时宽度（px） | `number` | `6` |
| `scrollHideDelay` | 滚动条隐藏延迟（ms） | `number` | `1000` |
| `onScroll` | viewport 滚动回调（触底加载等场景） | `UIEventHandler` | - |
| `viewportRef` | viewport（实际滚动元素）的 ref，用于外部控制滚动位置 | `Ref<HTMLDivElement>` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |
| `children` | 子内容 | `ReactNode` | - |

### fill：在 flex / grid 容器中撑满高度

上下有固定区块、中间滚动时，三件事都要写，缺一不可：

```tsx
<div style={{ display: "flex", flexDirection: "column", maxHeight: 300 }}>
  <div>固定头部</div>
  <ScrollArea fill style={{ flex: 1, minHeight: 0 }}>
    <LongList />
  </ScrollArea>
  <div>固定底部</div>
</div>
```

| 写法 | 作用 | 漏掉的后果 |
|------|------|-----------|
| `fill` | viewport 按 flex 分配结果取高，而非继承外层尺寸 | 列表末尾滚不到，差的正是头尾高度 |
| `flex: 1` | 占满头尾之外的剩余空间 | 高度由内容决定，不参与空间分配 |
| `minHeight: 0` | 抵消 flex item 默认的 `min-height: auto` | 内容顶穿外层限高，滚动条不出现 |

`fill` 的必要性在于 `inherit` 取的是父级**样式值**而不是布局结果。组件内部默认让 viewport 走 `height: inherit`，当 ScrollArea 作为 flex item 被头尾压缩时，继承到的仍是「含头尾的整高」，viewport 因此比 ScrollArea 自身高出头尾的量。多出的部分被 `overflow: hidden` 裁掉且不在滚动范围内，列表最后一项永远露不全。

开启后组件会占用根节点的 `display`（转为 flex 容器），因此**不要再通过 `className` / `style` 设 `display`**，需要额外布局请在外面包一层。这也是它不做默认值的原因 —— 默认路径下根节点的 `display` 仍归消费方所有。

不在 flex / grid 容器里（自己传 `height` / `maxHeight`，或父级高度确定）时不需要 `fill`，保持默认即可。
