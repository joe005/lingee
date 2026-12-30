# Lingee 原型协作硬约束

工程命令与源码结构见 [README.md](README.md)；多人协作、页面文件归属、Repo Wiki 与提交推送时的变更记录细则见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 改动前必读

- 新增或修改**原型界面**前，先读 [lingee-prototype-design](.agents/skills/lingee-prototype-design/SKILL.md) 与 [DESIGN.md](DESIGN.md)（以 `src/styles/tokens.css` 与现有共享组件为最终事实来源；改 `tokens.css` 同步改 `DESIGN.md`）。纯数据、服务配置或文档改动不触发。
- **组件库基准**：画任何新页面或新弹窗均须对齐 **Lingee Design**（`lingee-ui@0.0.31` / `lingee-icon@1.0.26`，[离线参考包](docs/design-system/lingee-ui/README.md) 含 45 组件 API、234 语义 Token、1009 图标索引）；本原型不引入 React，按 `DESIGN.md`「45 组件 → 原型复用映射表」落地。
- 新页面与新弹窗默认套用 [DESIGN.md](DESIGN.md) 顶部「新原型默认速查卡」与「标准骨架」，直接复用 `src/styles/parts/shared-primitives.css`（`.ui-row` / `.ui-between` / `.ui-stack` / `.ui-ellipsis` / `.ui-btn` / `.ui-tag` / `.ui-dialog` / `.ui-input` / `.ui-textarea` / `.ui-field` / `.ui-switch` / `.ui-checkbox` / `.ui-radio` / `.ui-tabs` / `.ui-alert` / `.ui-card` / `.ui-table` / `.ui-empty` / `.ui-steps` 等）。
- 界面文案：标题、控件只写名称，不加标签、副标题和补充说明；交互规则写进 `docs/`。

## 源码硬约束

1. `src/styles/app.css` 的 `@import` 顺序与 `src/scripts/main.js` 的初始化/模块求值顺序**不可调整**；标注「保留以维持模块求值顺序」的裸 `import` 不可删。
2. 模块只放声明，副作用放进 `init*()`；智能体、协作开发、Design System 新模块在各自 `entry.js` 接线，不改 `main.js`。
3. 跨模块写共享状态走 `set_xxx()`（ES import 绑定只读）；页面间通过数据模块导出函数与 `lingee:*` 事件协作（如 `lingee:collab-nav`），不直接改别页 DOM。
4. 按页面隔离源码（`src/views/`、`src/modals/`、`src/styles/parts/`、`src/scripts/features/`），保持产物 `dist/index.html` 为可独立打开单文件；新增独立页面走 `src/scripts/pages/README.md` 自动接线。

## 禁止顺手改的文件

- **废弃页面归档快照**：`src/views/backup/`、`src/modals/backup/`、`src/styles/parts/collab/backup/`、`src/views/collab/tasks-legacy.html`、`src/scripts/features/collab/task-board.js`、`src/styles/parts/collab/12-workbench-detail.css`。除非用户明确要求，禁止同步修改。
- **变更记录**：日常开发**不读、不写** `CHANGELOG.md` 和 `src/scripts/features/changelog-entries/`，仅在用户要求提交推送时按 [CONTRIBUTING.md](CONTRIBUTING.md) 处理。

## 验证与同步

- **禁止自动启动浏览器验证**；开发收尾必须运行 `npm run review && npm run build`（`review` 已含 `check` 与改动审查；浏览器操作仅在用户明确要求时执行）。
- 本地 `pre-commit` 钩子会在提交时自动执行 `npm run review:staged`（仅拦截阻断问题，不拦截提醒项）。
- 新增或修改交互时，同一提交同步更新 `docs/*.md`（入口 `docs/README.md`）；无交互变化时在提交说明写“文档无需更新”。
- 共享文件修改、Git 拉取与冲突处理细则见 [CONTRIBUTING.md](CONTRIBUTING.md)；提交只 `git add` 自己改的文件。
