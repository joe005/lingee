# InfiniteScroll 无限滚动

列表滚动到底部自动加载下一页，内置并发去重、首屏续拉与失败熔断

- 导入：`import { InfiniteScroll } from "lingee-ui";`
- 可用类型：`InfiniteScrollProps`, `InfiniteScrollTarget`

## 最小示例

```tsx
import { useState } from "react";
import { InfiniteScroll, ScrollArea } from "lingee-ui";

/** 模拟分页请求 */
function fetchPage(page: number): Promise<string[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(Array.from({ length: 10 }, (_, i) => `Item ${page * 10 + i + 1}`));
    }, 600);
  });
}

const TOTAL_PAGES = 3;

export default function Basic() {
  const [items, setItems] = useState<string[]>([]);
  const [page, setPage] = useState(0);

  const hasMore = page < TOTAL_PAGES;

  const loadMore = async () => {
    const next = await fetchPage(page);
    setItems((prev) => [...prev, ...next]);
    setPage((prev) => prev + 1);
  };

  return (
    <ScrollArea fill style={{ height: 240 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12 }}>
        {items.map((item) => (
          <div
            key={item}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              background: "var(--lg-g-bg-color-black-faint)",
              color: "var(--lg-g-fg-color-black-strong)",
            }}
          >
            {item}
          </div>
        ))}
        <InfiniteScroll loadMore={loadMore} hasMore={hasMore} />
      </div>
    </ScrollArea>
  );
}
```

## API

继承 `HTMLAttributes<HTMLDivElement>`（不含 `children`）。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| loadMore | 加载下一页，必须返回 Promise。`isRetry` 为 true 表示由用户点击重试触发 | `(isRetry: boolean) => Promise<void>` | — |
| hasMore | 是否还有更多数据，为 false 时停止观测并渲染「没有更多」态 | `boolean` | — |
| threshold | 距容器底部多少像素时触发 | `number` | `80` |
| scrollTarget | 显式指定滚动容器，缺省自动查找最近可滚动祖先 | `HTMLElement \| Window \| null \| (() => HTMLElement \| Window \| null)` | — |
| loading | 加载中的自定义内容，传 `null` 则不渲染 | `ReactNode` | `Empty.Card` inline 加载态 |
| noMore | 无更多数据时的自定义内容，传 `null` 则不渲染 | `ReactNode` | `Empty.Card` inline 空态 |
| error | 加载失败时的自定义内容，函数形态可拿到重试句柄 | `ReactNode \| ((retry: () => void) => ReactNode)` | `Empty.Card` inline 错误态 + 重试 |
| className | 自定义类名 | `string` | — |
| style | 自定义行内样式 | `CSSProperties` | — |
