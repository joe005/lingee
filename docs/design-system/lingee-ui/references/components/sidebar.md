# Sidebar 侧边栏

侧边栏复合组件，提供根容器、页签、导航项、分组、列表项、占位项与底栏，通过 Sidebar.xxx 组合使用。

- 导入：`import { Sidebar, SidebarRoot, SidebarHeader, SidebarStickyHeader, SidebarTabBar, SidebarNavItem, SidebarCollapsibleNavItem, SidebarGroupHeader, SidebarListItem, SidebarCollapsibleListItem, SidebarShowMoreRow, SidebarEmpty, SidebarFolderNode, SidebarFolderSection, SidebarFooter, SidebarFooterUser, SidebarFooterMenuStaticRow, SidebarFooterBadge, SidebarUsageBar, SidebarUsagePanel, SidebarUsagePanelSection, SidebarFeedbackModal, SidebarFeedbackSubmitPanel, SidebarFeedbackField, SidebarFeedbackFileWall, SidebarFeedbackHistoryPanel, SidebarFeedbackHistoryItem, SidebarFeedbackDetail, SidebarFeedbackAttachmentRow, SidebarFeedbackSimilarItem, SidebarAuthImage, formatFileSize } from "lingee-ui";`
- 可用类型：`FeedbackAttachment`, `FeedbackStatus`, `FeedbackHistoryItem`, `FeedbackReply`, `FeedbackSimilarItem`, `FeedbackHistoryDetail`, `FeedbackTabKey`, `FeedbackFileWallItem`, `SidebarFeedbackModalProps`, `SidebarFeedbackSubmitPanelProps`, `SidebarFeedbackFieldProps`, `SidebarFeedbackFileWallProps`, `SidebarFeedbackHistoryPanelProps`, `SidebarFeedbackHistoryItemProps`, `SidebarFeedbackDetailProps`, `SidebarFeedbackAttachmentRowProps`, `SidebarFeedbackSimilarItemProps`, `SidebarAuthImageProps`, `SidebarRootProps`, `SidebarHeaderProps`, `SidebarStickyHeaderProps`, `SidebarTabBarProps`, `SidebarTabItem`, `SidebarNavItemProps`, `SidebarCollapsibleNavItemProps`, `SidebarCollapsibleNavItemChild`, `SidebarCaretTone`, `SidebarGroupHeaderProps`, `SidebarListItemProps`, `SidebarIndicatorType`, `SidebarCollapsibleListItemProps`, `SidebarShowMoreRowProps`, `SidebarEmptyProps`, `SidebarCaretPlacement`, `SidebarFolderNodeProps`, `SidebarFolderSectionProps`, `SidebarFolderStatus`, `SidebarFolderStatusText`, `SidebarFooterProps`, `SidebarFooterUserProps`, `SidebarFooterMenuStaticRowProps`, `SidebarFooterBadgeProps`, `SidebarUsageBarProps`, `SidebarUsageTone`, `SidebarUsagePanelProps`, `SidebarUsagePanelSectionProps`

## 最小示例

```tsx
import { useState } from "react";
import { Sidebar, ScrollArea } from "lingee-ui";
import { List, Enterprise, NewChat, AlarmClock, Agent } from "lingee-icon";

export default function BasicDemo() {
  const [tab, setTab] = useState("work");
  const [active, setActive] = useState("new-task");

  return (
    <Sidebar.Root style={{ height: 320, borderRadius: 12, paddingTop: 10 }}>
      <Sidebar.TabBar
        items={[
          { key: "work", label: "工作", icon: <List size={20} /> },
          { key: "manage", label: "管理", icon: <Enterprise size={20} /> },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      <ScrollArea className="lg-sidebar__scroll">
        {/* 区块内缩用 lg-sidebar__section，无需自行写 padding */}
        <div className="lg-sidebar__section">
          <Sidebar.NavItem
            icon={<NewChat size={18} />}
            label="新任务"
            active={active === "new-task"}
            onClick={() => setActive("new-task")}
          />
          <Sidebar.NavItem
            icon={<AlarmClock size={18} />}
            label="定时任务"
            active={active === "scheduled"}
            onClick={() => setActive("scheduled")}
          />
          <Sidebar.NavItem
            icon={<Agent size={18} />}
            label="智能体"
            active={active === "agent"}
            onClick={() => setActive("agent")}
          />
        </div>
      </ScrollArea>
    </Sidebar.Root>
  );
}
```

## API

### Sidebar.Root

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `width` | 展开宽度（px） | `number` | `280` |
| `collapsed` | 折叠态。传入即启用双层结构与宽度过渡；不传则宽度恒定 | `boolean` | - |
| `safeAreaTop` | 顶部安全区高度（px），用于让位固定顶栏 | `number` | `0` |

### Sidebar.Header

纯插槽容器。平台相关处理（窗口拖拽区、系统按钮避让）由消费方通过 `children` 与 `style` 注入。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `children` | 内容 | `ReactNode` | - |

### Sidebar.StickyHeader

继承原生 `div` 属性。必须作为滚动容器的直接子元素，才能相对该容器吸顶。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `children` | 占满剩余宽度的主内容 | `ReactNode` | - |
| `actions` | 固定在右侧的操作区 | `ReactNode` | - |

### Sidebar.TabBar

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `items` | 页签列表 `{ key, label, icon?, disabled?, ariaLabel? }` | `SidebarTabItem[]` | - |
| `activeKey` | 当前选中 key | `string` | - |
| `onChange` | 切换回调 | `(key: string) => void` | - |

页签显隐过滤（如权限控制）请在传入 `items` 前完成，组件不介入。

### Sidebar.NavItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `icon` | 左侧图标 | `ReactNode` | - |
| `label` | 文本 | `ReactNode` | - |
| `active` | 选中态 | `boolean` | `false` |
| `disabled` | 禁用态 | `boolean` | `false` |
| `badge` | 右侧徽章插槽。传纯文本即得药丸样式；传自带样式的节点可覆盖 | `ReactNode` | - |
| `onClick` | 点击回调 | `() => void` | - |

文本溢出时自动显示 Tooltip，无需外层包裹。

### Sidebar.CollapsibleNavItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `icon` | 左侧图标 | `ReactNode` | - |
| `label` | 分组标题 | `ReactNode` | - |
| `active` | 头部高亮。任一后代（含多级子项）active 时不高亮 | `boolean` | `false` |
| `caretTone` | 箭头视觉层级。`muted` 叠加弱化透明度，`default` 保留语义色完整不透明度 | `"muted" \| "default"` | `"muted"` |
| `open` | 受控展开态 | `boolean` | - |
| `defaultOpen` | 非受控初始展开态 | `boolean` | `false` |
| `onOpenChange` | 展开态变化回调 | `(next: boolean) => void` | - |
| `onLabelClick` | 标签区点击。传入后标签与箭头分离命中 | `() => void` | - |
| `items` | 子项列表，子项带 `items` 时渲染为子分组，字段见下表 | `SidebarCollapsibleNavItemChild[]` | - |
| `extra` | 头部右侧插槽 | `ReactNode` | - |
| `disabled` | 禁用态 | `boolean` | `false` |
| `expandLabel` / `collapseLabel` | 箭头无障碍标签，子分组箭头同样使用 | `string` | - |

### SidebarCollapsibleNavItemChild

`Sidebar.CollapsibleNavItem` 的 `items` 元素，带 `items` 时可继续嵌套。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `key` | 唯一标识 | `string` | - |
| `label` | 文本 | `ReactNode` | - |
| `active` | 选中态。任一后代 active 时本行不高亮 | `boolean` | `false` |
| `disabled` | 禁用态 | `boolean` | `false` |
| `onClick` | 点击回调。本项带 `items` 时传入则标签与箭头分离命中，不传则整行只切换展开 | `() => void` | - |
| `items` | 下级子项，非空时本项渲染为可折叠子分组 | `SidebarCollapsibleNavItemChild[]` | - |
| `open` | 子分组受控展开态，仅 `items` 非空时生效 | `boolean` | - |
| `defaultOpen` | 子分组非受控初始展开态 | `boolean` | `false` |
| `onOpenChange` | 子分组展开态变化回调 | `(next: boolean) => void` | - |

### Sidebar.GroupHeader

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 标题 | `ReactNode` | - |
| `collapsible` | 可折叠 | `boolean` | `false` |
| `expanded` | 展开态，仅 `collapsible` 时生效 | `boolean` | `true` |
| `onToggle` | 切换回调 | `() => void` | - |
| `actions` | 右侧操作区插槽 | `ReactNode` | - |

折叠箭头与操作区均仅悬停显现，展开态也不常显。

### Sidebar.ListItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 标题 | `ReactNode` | - |
| `active` | 选中态 | `boolean` | `false` |
| `indicator` | 状态指示器 | `"running" \| "clarification" \| "unread" \| null` | - |
| `prefix` | 标题前插槽 | `ReactNode` | - |
| `onSelect` | 点击回调 | `() => void` | - |
| `menu` | 右侧菜单插槽（需自带触发按钮） | `ReactNode` | - |

### Sidebar.ShowMoreRow

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `expanded` | 列表是否已全部展开，决定箭头朝向 | `boolean` | - |
| `label` | 行内文案，由消费方按 `expanded` 传入 | `ReactNode` | - |
| `onToggle` | 点击回调 | `() => void` | - |

### Sidebar.Empty

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 主行，说明当前状态 | `ReactNode` | - |
| `hint` | 副行，指出下一步动作；不传只渲染主行 | `ReactNode` | - |

### Sidebar.CollapsibleListItem

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `icon` | 头部图标。需随展开态切换时由消费方传入对应图标 | `ReactNode` | - |
| `title` | 标题 | `ReactNode` | - |
| `expanded` | 展开态 | `boolean` | `false` |
| `onToggle` | 切换回调 | `() => void` | - |
| `caretPlacement` | 箭头位置。`title` 紧跟标题、悬停才显现；`end` 恒在行尾且常显 | `"title" \| "end"` | `"title"` |
| `actions` | 头部操作区插槽 | `ReactNode` | - |
| `actionsVisible` | 操作区常显。菜单打开时置 `true` | `boolean` | `false` |
| `active` | 头部高亮 | `boolean` | `false` |
| `children` | 展开区内容 | `ReactNode` | - |
| `expandLabel` / `collapseLabel` | 无障碍标签 | `string` | - |

### Sidebar.FolderSection

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 区块标题 | `ReactNode` | - |
| `expanded` | 展开态。收起时连占位一起不渲染 | `boolean` | `true` |
| `onToggle` | 切换回调 | `() => void` | - |
| `status` | 取数状态 | `"loading" \| "empty" \| "error" \| "ready"` | `"ready"` |
| `statusText` | 覆盖三态文案，未传字段回退 locale | `Partial<{ loading, empty, error }>` | - |
| `onRetry` | 重试回调，仅 `status="error"` 时生效 | `() => void` | - |
| `actions` | 标题行右侧操作区插槽 | `ReactNode` | - |
| `actionsVisible` | 操作区常显 | `boolean` | `false` |
| `children` | 文件夹列表，仅 `status="ready"` 且展开时渲染 | `ReactNode` | - |

### Sidebar.FolderNode

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `name` | 文件夹名称 | `ReactNode` | - |
| `icon` | 覆盖左侧图标。缺省时内置文件夹图标并随展开态切换 | `ReactNode` | - |
| `expanded` | 展开态 | `boolean` | `false` |
| `onToggle` | 切换回调 | `() => void` | - |
| `status` | 展开区取数状态 | `"loading" \| "empty" \| "error" \| "ready"` | `"ready"` |
| `statusText` | 覆盖三态文案，未传字段回退 locale | `Partial<{ loading, empty, error }>` | - |
| `onRetry` | 重试回调，仅 `status="error"` 时生效 | `() => void` | - |
| `actions` | 头部操作区插槽 | `ReactNode` | - |
| `actionsVisible` | 操作区常显。菜单打开时置 `true` | `boolean` | `false` |
| `active` | 头部高亮 | `boolean` | `false` |
| `children` | 展开区内容，仅 `status="ready"` 时渲染 | `ReactNode` | - |
| `expandLabel` / `collapseLabel` | 无障碍标签，缺省回退 locale | `string` | - |

### Sidebar.Footer

继承 `Sidebar.FooterUser` 的全部属性（不传 `children` 时透传给内建用户区），另有：

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `actions` | 右侧动作区插槽 | `ReactNode` | - |
| `children` | 自定义左侧内容，传入时忽略 `avatar`/`name` 等 | `ReactNode` | - |

### Sidebar.FooterUser

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `avatar` | 头像插槽 | `ReactNode` | - |
| `name` | 名称，为空时不渲染身份区 | `ReactNode` | - |
| `nameSuffix` | 名称后插槽（套餐标签等） | `ReactNode` | - |
| `menuOpen` | 菜单展开态，驱动触发区高亮与箭头旋转 | `boolean` | `false` |
| `showCaret` | 是否显示展开箭头 | `boolean` | `false` |
| `nameTooltip` | 姓名超长时 hover 出全称提示 | `boolean` | `true` |
| `onTriggerClick` | 点击触发区，回传 `DOMRect` 供手动定位浮层 | `(rect: DOMRect) => void` | - |

### Sidebar.FooterMenuStaticRow

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `icon` | 行首图标 | `ReactNode` | - |
| `children` | 行内容 | `ReactNode` | - |

### Sidebar.FooterBadge

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `dot` | 是否显示未读红点 | `boolean` | `false` |
| `children` | 被包裹的按钮 | `ReactNode` | - |

### Sidebar.UsageBar

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `used` | 已用量 | `number` | - |
| `total` | 总量。为 0 时进度按 0 处理 | `number` | - |
| `formatNumber` | 数字格式化（千分位/小数位依赖 locale） | `(n: number) => string` | `String` |
| `percentSuffix` | 总量后缀，如「（65%）」 | `ReactNode` | - |
| `remainingPrefix` | 剩余量前缀，如「剩余 」 | `ReactNode` | - |
| `ariaLabel` | 进度条无障碍标签 | `string` | - |

### Sidebar.UsagePanel

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 面板标题，为空时不渲染头部 | `ReactNode` | - |
| `loading` | 加载态，展示骨架屏并隐藏内容 | `boolean` | `false` |
| `children` | 各额度分区 | `ReactNode` | - |

### Sidebar.UsagePanelSection

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `title` | 分区标题 | `ReactNode` | - |
| `extra` | 标题行右侧附加信息，如到期日 | `ReactNode` | - |
| `children` | 分区内容，通常是一个 `UsageBar` | `ReactNode` | - |
