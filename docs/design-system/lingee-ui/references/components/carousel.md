# Carousel 轮播容器

水平轮播容器，用于在一屏内循环展示一组内容，支持自动播放、拖拽切换与圆点指示器。

- 导入：`import { Carousel, CarouselItem } from "lingee-ui";`
- 可用类型：`CarouselProps`, `CarouselItemProps`, `CarouselApi`, `CarouselDotsPlacement`

## 最小示例

```tsx
import { Carousel } from "lingee-ui";

const slides = ["Slide 1", "Slide 2", "Slide 3"];

export default function BasicDemo() {
  return (
    <Carousel autoplay loop style={{ borderRadius: 24, overflow: "hidden" }}>
      {slides.map((label) => (
        <Carousel.Item key={label}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: 200,
              background: "var(--lg-g-bg-color-primary-translucent-soft)",
              color: "var(--lg-g-fg-color-primary-default)",
              fontSize: 32,
              fontWeight: 600,
            }}
          >
            {label}
          </div>
        </Carousel.Item>
      ))}
    </Carousel>
  );
}
```

## API

### Carousel

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `children` | 轮播项，需为 `Carousel.Item` | `ReactNode` | - |
| `loop` | 是否循环轮播 | `boolean` | `true` |
| `autoplay` | 是否开启自动轮播 | `boolean` | `false` |
| `autoplayDelay` | 自动轮播间隔（ms），建议 3000 ~ 6000 | `number` | `4000` |
| `stopOnMouseEnter` | 鼠标移入时暂停，移出恢复 | `boolean` | `true` |
| `stopOnInteraction` | 手动交互后彻底停止自动轮播 | `boolean` | `false` |
| `draggable` | 是否允许拖拽 / 滑动切换 | `boolean` | `true` |
| `slidesPerView` | 每屏展示的轮播项数量 | `number` | `1` |
| `gap` | 轮播项之间的间距（px） | `number` | `0` |
| `defaultIndex` | 初始选中序号（0 开始） | `number` | `0` |
| `dots` | 是否展示圆点指示器 | `boolean` | `true` |
| `dotsPlacement` | 指示器位置 | `"inside" \| "outside"` | `"inside"` |
| `dotsGlassy` | 指示器是否使用半透明毛玻璃胶囊底 | `boolean` | `false` |
| `arrows` | 是否展示左右箭头 | `boolean` | `false` |
| `onChange` | 选中项变化回调 | `(index: number) => void` | - |
| `apiRef` | 获取轮播实例 | `Ref<CarouselApi>` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### Carousel.Item

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `children` | 轮播项内容 | `ReactNode` | - |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |

### CarouselApi

| 方法 | 说明 | 类型 |
|------|------|------|
| `scrollTo` | 跳转到指定序号，`jump` 为 `true` 时不播放过渡 | `(index: number, jump?: boolean) => void` |
| `scrollPrev` | 上一张 | `() => void` |
| `scrollNext` | 下一张 | `() => void` |
| `canScrollPrev` | 是否可向前翻页（`loop` 下恒为 `true`） | `() => boolean` |
| `canScrollNext` | 是否可向后翻页（`loop` 下恒为 `true`） | `() => boolean` |
| `selectedIndex` | 当前选中序号 | `() => number` |
| `count` | 总页数 | `() => number` |
| `play` | 启动自动轮播 | `() => void` |
| `stop` | 暂停自动轮播 | `() => void` |
| `reInit` | 重新初始化 | `() => void` |

## 注意事项

- 圆角需设置在 `Carousel` 根节点上，内部 viewport 通过 `border-radius: inherit` 继承裁剪
- `autoplayDelay` 变化不会自动应用到已挂载的实例，如需动态切换请配合 `key` 强制重挂载
- 内容色彩复杂导致圆点对比度不足时，开启 `dotsGlassy` 增加胶囊底
