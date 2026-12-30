# PersonPicker 选人

组织人员选择器，支持组织层级下钻、远程搜索与已选汇总，数据由消费方注入。

- 导入：`import { PersonPicker, PersonPickerPanel, DEFAULT_TABS as PERSON_PICKER_DEFAULT_TABS, ENTITY_TYPE_ORDER as PERSON_PICKER_TYPE_ORDER, entityKey as personPickerEntityKey, usePickerState as usePersonPickerState } from "lingee-ui";`
- 可用类型：`PickerGroup`, `PickerState`, `UsePickerStateOptions`, `PersonPickerProps`, `PersonPickerPanelProps`, `PickerTabKey`, `PickerEntity`, `PickerEntityType`, `PickerExtra`, `PickerSection`, `PickerPaneData`, `PickerOrgPathItem`, `PickerTabChangeContext`, `PickerMode`, `PickerChangeInfo`, `PickerSelectedCount`

## 最小示例

```tsx
import { useMemo, useState } from "react";
import { Button, PersonPicker } from "lingee-ui";
import type { PickerEntity, PickerOrgPathItem, PickerPaneData, PickerTabKey } from "lingee-ui";

/**
 * 子部门。键为父级 id，值为该层级下的子部门。
 *
 * 带 hasChildren 的行点击整行即进入下一级，只有最前面的勾选框才是选中。
 */
const CHILD_DEPARTMENTS: Record<string, PickerEntity[]> = {
  root: [
    { type: "org", id: "eng", name: "Engineering", desc: "86", hasChildren: true },
    { type: "org", id: "mkt", name: "Marketing", desc: "24", hasChildren: true },
    { type: "org", id: "fin", name: "Finance", desc: "12" },
  ],
  eng: [
    { type: "org", id: "eng-web", name: "Web Platform", desc: "31", hasChildren: true },
    { type: "org", id: "eng-api", name: "API Services", desc: "28" },
    { type: "org", id: "eng-qa", name: "Quality Assurance", desc: "15" },
  ],
  "eng-web": [
    { type: "org", id: "eng-web-ui", name: "Design System", desc: "9" },
    { type: "org", id: "eng-web-app", name: "Application Shell", desc: "11" },
  ],
  mkt: [
    { type: "org", id: "mkt-brand", name: "Brand", desc: "8" },
    { type: "org", id: "mkt-growth", name: "Growth", desc: "10" },
  ],
};

/** 各层级的直属成员 */
const MEMBERS: Record<string, PickerEntity[]> = {
  root: [{ type: "person", id: "p1", name: "Avery Stone", code: "10001", deptName: "Executive" }],
  eng: [
    { type: "person", id: "p2", name: "Blake Rivers", code: "10002", deptName: "Engineering" },
    { type: "person", id: "p3", name: "Casey Lane", code: "10003", deptName: "Engineering" },
  ],
  "eng-web": [
    { type: "person", id: "p4", name: "Devon Pike", code: "10004", deptName: "Web Platform" },
    { type: "person", id: "p5", name: "Ellis Ward", code: "10005", deptName: "Web Platform" },
    { type: "person", id: "p6", name: "Frankie Hale", code: "10006", deptName: "Web Platform" },
  ],
  "eng-web-ui": [
    { type: "person", id: "p7", name: "Georgia Mills", code: "10007", deptName: "Design System" },
  ],
  "eng-api": [
    { type: "person", id: "p8", name: "Harper Quinn", code: "10008", deptName: "API Services" },
    { type: "person", id: "p9", name: "Indigo Reese", code: "10009", deptName: "API Services" },
  ],
  mkt: [{ type: "person", id: "p10", name: "Jordan Vale", code: "10010", deptName: "Marketing" }],
  fin: [{ type: "person", id: "p11", name: "Kai Monroe", code: "10011", deptName: "Finance" }],
};

const ALL_MEMBERS = Object.values(MEMBERS).flat();

export default function Basic() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PickerTabKey>("org");
  const [path, setPath] = useState<PickerOrgPathItem[]>([]);
  const [keyword, setKeyword] = useState("");
  const [result, setResult] = useState<PickerEntity[]>([]);

  const currentId = path.length > 0 ? path[path.length - 1].id : "root";

  // 组件不持有数据：页签、层级与搜索词变化后由此处换出新的 data
  const data = useMemo<PickerPaneData>(() => {
    if (keyword.trim()) {
      const hit = ALL_MEMBERS.filter((item) =>
        item.name.toLowerCase().includes(keyword.trim().toLowerCase()),
      );
      return { sections: [{ key: "search", items: hit }] };
    }

    const children = CHILD_DEPARTMENTS[currentId] ?? [];
    if (tab === "org") return { orgNodes: children };

    return {
      selectAll: true,
      sections: [{ key: "members", title: "Members", items: MEMBERS[currentId] ?? [] }],
      orgNodes: children,
    };
  }, [currentId, keyword, tab]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open picker
      </Button>
      <span style={{ color: "var(--lg-g-fg-color-black-default)", fontSize: 12 }}>
        {result.length > 0 ? `Confirmed: ${result.length}` : "Nothing confirmed yet"}
      </span>

      <PersonPicker
        open={open}
        onOpenChange={setOpen}
        tabs={["org", "person"]}
        activeTab={tab}
        onTabChange={setTab}
        orgPath={path}
        onOrgPathChange={setPath}
        keyword={keyword}
        onSearch={setKeyword}
        data={data}
        onConfirm={setResult}
      />
    </div>
  );
}
```

## API

### PersonPicker

继承 `PersonPickerPanelProps`，额外提供弹窗外壳相关属性。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `open` | 是否打开（受控） | `boolean` | - |
| `onOpenChange` | 开关状态变化回调 | `(open: boolean) => void` | - |
| `title` | 标题，不传时取语言包 | `ReactNode` | `选择人员` |
| `okText` | 确认按钮文案 | `string` | `确定` |
| `cancelText` | 取消按钮文案 | `string` | `取消` |
| `okLoading` | 确认按钮 loading | `boolean` | `false` |
| `okDisabledWhenEmpty` | 未选中任何项时禁用确认按钮 | `boolean` | `true` |
| `onConfirm` | 点击确认，回传已选项；返回 Promise 时按钮自动 loading。**承载模式下不触发** | `(value: PickerEntity[]) => void \| Promise<void>` | - |
| `onCancel` | 点击取消、关闭按钮或 Esc | `() => void` | - |
| `width` | 弹窗宽度 | `number` | `720` |
| `zIndex` | 自定义 z-index | `number` | - |
| `hostModal` | 宿主弹窗配置，透传给内部 `Dialog`。承载模式下本组件不产出 DOM，底部按钮需由承载页自绘 | `DialogHostModal` | - |

### PersonPickerPanel

左右分栏内容体，不含弹窗外壳。

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| `tabs` | 启用的页签及顺序；仅剩一个时不渲染页签栏 | `PickerTabKey[]` | `["org", "person"]` |
| `activeTab` | 当前页签（受控） | `PickerTabKey` | - |
| `defaultActiveTab` | 默认页签，缺省取 `tabs` 首项 | `PickerTabKey` | - |
| `onTabChange` | 页签切换回调 | `(key: PickerTabKey) => void` | - |
| `tabLabels` | 覆盖页签文案 | `Partial<Record<PickerTabKey, ReactNode>>` | - |
| `data` | 左栏当前要渲染的数据 | `PickerPaneData` | `{}` |
| `loading` | **换批**加载中，展示骨架屏；优先级高于 `loadError`。追加下一页时不要置真 | `boolean` | `false` |
| `loadingDelay` | 骨架屏延迟显示毫秒数，避免快请求下的白闪 | `number` | `200` |
| `loadError` | 加载失败 | `boolean` | `false` |
| `onRetry` | 失败重试回调，传入后才出现重试入口 | `() => void` | - |
| `hasMore` | 列表是否还有下一页 | `boolean` | `false` |
| `onLoadMore` | 加载下一页，须返回 Promise | `(isRetry: boolean) => Promise<void>` | - |
| `value` | 已选项（受控） | `PickerEntity[]` | - |
| `defaultValue` | 默认已选项（非受控） | `PickerEntity[]` | `[]` |
| `onChange` | 已选项变化回调 | `(value: PickerEntity[], info: PickerChangeInfo) => void` | - |
| `keyword` | 搜索词（受控），非空即进入搜索态 | `string` | - |
| `onSearch` | 搜索词变化回调，已去抖 | `(keyword: string) => void` | - |
| `searchDebounce` | 搜索去抖毫秒数 | `number` | `300` |
| `searchPlaceholder` | 搜索框 placeholder | `string` | `搜索姓名、工号` |
| `orgPath` | 当前组织层级路径（受控），不含根节点 | `PickerOrgPathItem[]` | - |
| `onOrgPathChange` | 层级变化回调（面包屑回跳与行尾下钻） | `(path: PickerOrgPathItem[]) => void` | - |
| `resetPathOnTabChange` | 切页签是否回根层；传函数可按层级逐次决定；受控时改为调 `onOrgPathChange([])` 请求重置 | `boolean \| ((ctx: PickerTabChangeContext) => boolean)` | `true` |
| `onExpandOrg` | 把组织展开为其下全部人员（递归）。传入后「选择人员」页签勾选组织即选中其下所有人 | `(org: PickerEntity) => Promise<PickerEntity[]>` | - |
| `onExpandOrgError` | `onExpandOrg` 失败时触发，需由消费方提示用户 | `(org: PickerEntity, error: unknown) => void` | - |
| `onSelectAll` | 「全选」时拉取当前范围的全部实体。不传则全选只覆盖已加载项 | `() => Promise<PickerEntity[]>` | - |
| `onSelectAllError` | `onSelectAll` 失败时触发，需由消费方提示用户 | `(error: unknown) => void` | - |
| `mode` | 选择模式；`single` 下新选中项替换旧值 | `"multiple" \| "single"` | `"multiple"` |
| `max` | 最多可选数量 | `number` | - |
| `onExceed` | 将超过 `max` 时触发，本次勾选被丢弃 | `(max: number) => void` | - |
| `paneHeight` | 左右分栏高度。`"fill"` 撑满父容器（需父容器有确定高度），用于嵌入形态 | `number \| "fill"` | `456` |
| `className` | 自定义类名 | `string` | - |
| `style` | 自定义样式 | `CSSProperties` | - |
