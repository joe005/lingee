# 语义 Token 全表

组件库 `0.0.31`。仅列语义层（`--lg-g-*`）。

亮色、暗色与暖棕**变量名完全相同**，给 `<html>` 加 `data-theme="dark"` 或 `data-theme="warm"` 即自动切换，业务代码只写一次。

暖棕与亮色只有少数 Token 取值不同，单独列在「暖棕主题」一节，全表不再重复暖棕列。

下表「亮色 / 暗色」列是各主题下的最终色值，用途有两个：

1. **拿设计稿色值反查 Token** — 直接搜 hex 即可命中
2. **判断同名 Token 在两套主题下的语义是否一致** — 少数 Token 亮暗映射不对称（如 `*-faint` 亮色是实色浅底、暗色是半透明叠加），选型时需要看两列

**业务代码禁止直接写这些色值，也禁止引用 primitives 色板**，色值仅供查阅与比对。

## ⚠️ 已废弃的错拼 Token

以下 Token 早期从设计源文件带入了拼写错误，现已提供正确拼写。
错拼名作为兼容别名保留（与正确名同值，供存量项目过渡），**后续版本会移除**：

| 正确拼写（用这个） | 已废弃，勿再使用 |
|-------------------|-----------------|
| `var(--lg-g-fg-color-black-faint)` | ~~`--lg-g-fg-color-black-aint`~~ |
| `var(--lg-g-fg-color-indigo-default)` | ~~`--lg-g-fg-color-indigo-defauit`~~ |
| `var(--lg-g-fg-color-lime-default)` | ~~`--lg-g-fg-color-lime-defauit`~~ |
| `var(--lg-g-fg-color-violet-default)` | ~~`--lg-g-fg-color-violet-defauit`~~ |
| `var(--lg-g-bg-color-emerald-translucent-soft)` | ~~`--lg-g-bg-color-emeraid-translucent-soft`~~ |

## 暖棕主题（2）

`data-theme="warm"` 是亮色的浅底变体，只有下列 Token 与亮色取值不同，其余同亮色：

| Token | 亮色 | 暖棕 |
|-------|------|------|
| `var(--lg-g-bg-color-page-default)` | `#F7F7FA` | `#F5F5F2` |
| `var(--lg-g-bg-color-navigation)` | `#F1F1F6` | `#F0EFEB` |

## 前景色 fg（color / fill / stroke）（61）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `var(--lg-g-fg-color-white-heavy)` | `#FFFFFF` | `#FFFFFF` |
| `var(--lg-g-fg-color-white-dark)` | `#FFFFFF` | `rgba(255, 255, 255, 0.28)` |
| `var(--lg-g-fg-color-black-moderate)` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `var(--lg-g-fg-color-black-faint)` | `rgba(0, 0, 0, 0.28)` | `rgba(255, 255, 255, 0.28)` |
| `var(--lg-g-fg-color-black-default)` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `var(--lg-g-fg-color-black-muted)` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `var(--lg-g-fg-color-black-strong)` | `rgba(0, 0, 0, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `var(--lg-g-fg-color-black-intense)` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `var(--lg-g-fg-color-primary-muted)` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `var(--lg-g-fg-color-primary-low)` | `#6D80FF` | `#6D80FF` |
| `var(--lg-g-fg-color-primary-default)` | `#495DFF` | `#495DFF` |
| `var(--lg-g-fg-color-primary-emphasis)` | `#3B47F2` | `#3B47F2` |
| `var(--lg-g-fg-color-warning-default)` | `#FF7700` | `#FF7700` |
| `var(--lg-g-fg-color-danger-muted)` | `#FF9EA6` | `rgba(255, 41, 59, 0.28)` |
| `var(--lg-g-fg-color-danger-low)` | `#FF293B` | `#FF293B` |
| `var(--lg-g-fg-color-danger-default)` | `#F12234` | `#F12234` |
| `var(--lg-g-fg-color-danger-emphasis)` | `#DA0B20` | `#DA0B20` |
| `var(--lg-g-fg-color-success-default)` | `#04B545` | `#04B545` |
| `var(--lg-g-fg-color-success-emphasis)` | `#078E3B` | `#078E3B` |
| `var(--lg-g-fg-color-blue-muted)` | `#A4C5FF` | `rgba(77, 137, 255, 0.28)` |
| `var(--lg-g-fg-color-blue-low)` | `#4D89FF` | `#4D89FF` |
| `var(--lg-g-fg-color-blue-default)` | `#2970FF` | `#2970FF` |
| `var(--lg-g-fg-color-blue-emphasis)` | `#155BE8` | `#155BE8` |
| `var(--lg-g-fg-color-amber-default)` | `#E28800` | `#E28800` |
| `var(--lg-g-fg-color-teal-default)` | `#00BFB8` | `#00BFB8` |
| `var(--lg-g-fg-color-purple-default)` | `#7F2AF3` | `#7F2AF3` |
| `var(--lg-g-fg-color-indigo-default)` | `#4343F5` | `#4343F5` |
| `var(--lg-g-fg-color-yellow-default)` | `#D1A600` | `#D1A600` |
| `var(--lg-g-fg-color-cyan-default)` | `#0083D4` | `#0083D4` |
| `var(--lg-g-fg-color-pink-default)` | `#ED1165` | `#ED1165` |
| `var(--lg-g-fg-color-fuchsia-default)` | `#ED1DB9` | `#ED1DB9` |
| `var(--lg-g-fg-color-emerald-default)` | `#009D72` | `#009D72` |
| `var(--lg-g-fg-color-lime-default)` | `#5FBA04` | `#5FBA04` |
| `var(--lg-g-fg-color-violet-default)` | `#572FF7` | `#572FF7` |
| `var(--lg-g-fg-color-warning-low)` | `#FF8D42` | `#FF8D42` |
| `var(--lg-g-fg-color-success-low)` | `#08CC50` | `#08CC50` |
| `var(--lg-g-fg-color-amber-low)` | `#FFB200` | `#FFB200` |
| `var(--lg-g-fg-color-teal-low)` | `#00E5E5` | `#00E5E5` |
| `var(--lg-g-fg-color-purple-low)` | `#8F40FF` | `#8F40FF` |
| `var(--lg-g-fg-color-indigo-low)` | `#5155F6` | `#5155F6` |
| `var(--lg-g-fg-color-yellow-low)` | `#FFE500` | `#FFE500` |
| `var(--lg-g-fg-color-cyan-low)` | `#00A3F4` | `#00A3F4` |
| `var(--lg-g-fg-color-pink-low)` | `#FF246D` | `#FF246D` |
| `var(--lg-g-fg-color-fuchsia-low)` | `#F858D0` | `#F858D0` |
| `var(--lg-g-fg-color-emerald-low)` | `#08C787` | `#08C787` |
| `var(--lg-g-fg-color-lime-low)` | `#74D70B` | `#74D70B` |
| `var(--lg-g-fg-color-violet-low)` | `#7858F9` | `#7858F9` |
| `var(--lg-g-fg-color-black-title)` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.46)` |
| `var(--lg-g-fg-color-black-blue-moderate)` | `rgba(0, 29, 65, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `var(--lg-g-fg-color-black-blue-faint)` | `rgba(0, 29, 65, 0.28)` | `rgba(255, 255, 255, 0.28)` |
| `var(--lg-g-fg-color-black-blue-default)` | `rgba(0, 29, 65, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `var(--lg-g-fg-color-black-blue-muted)` | `rgba(0, 29, 65, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `var(--lg-g-fg-color-black-blue-strong)` | `rgba(0, 29, 65, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `var(--lg-g-fg-color-black-blue-intense)` | `rgba(0, 29, 65, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `var(--lg-g-fg-color-white-moderate)` | `rgba(255, 255, 255, 0.18)` | `rgba(0, 0, 0, 0.18)` |
| `var(--lg-g-fg-color-white-faint)` | `rgba(255, 255, 255, 0.28)` | `rgba(0, 0, 0, 0.28)` |
| `var(--lg-g-fg-color-white-default)` | `rgba(255, 255, 255, 0.46)` | `rgba(0, 0, 0, 0.46)` |
| `var(--lg-g-fg-color-white-muted)` | `rgba(255, 255, 255, 0.64)` | `rgba(0, 0, 0, 0.64)` |
| `var(--lg-g-fg-color-white-title)` | `rgba(255, 255, 255, 0.64)` | `rgba(0, 0, 0, 0.46)` |
| `var(--lg-g-fg-color-white-strong)` | `rgba(255, 255, 255, 0.82)` | `rgba(0, 0, 0, 0.82)` |
| `var(--lg-g-fg-color-white-intense)` | `rgba(255, 255, 255, 0.94)` | `rgba(0, 0, 0, 0.94)` |

## 背景色 bg（background）（108）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `var(--lg-g-bg-color-white-emphasis)` | `rgba(255, 255, 255, 0.64)` | `rgba(255, 255, 255, 0.04)` |
| `var(--lg-g-bg-color-white-heavy)` | `#FFFFFF` | `#232426` |
| `var(--lg-g-bg-color-white-translucent-heavy)` | `#FFFFFF` | `rgba(255, 255, 255, 0.12)` |
| `var(--lg-g-bg-color-white-translucent-strong)` | `rgba(255, 255, 255, 0.82)` | `rgba(35, 36, 38, 0.82)` |
| `var(--lg-g-bg-color-white-translucent-ghost)` | `rgba(255, 255, 255, 0)` | `rgba(35, 36, 38, 0)` |
| `var(--lg-g-bg-color-black-ghost)` | `rgba(0, 0, 0, 0)` | `rgba(255, 255, 255, 0)` |
| `var(--lg-g-bg-color-black-hint)` | `rgba(0, 0, 0, 0.02)` | `rgba(255, 255, 255, 0.03)` |
| `var(--lg-g-bg-color-black-faint)` | `rgba(0, 0, 0, 0.03)` | `rgba(255, 255, 255, 0.03)` |
| `var(--lg-g-bg-color-black-dim)` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.06)` |
| `var(--lg-g-bg-color-black-subtle)` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.08)` |
| `var(--lg-g-bg-color-black-soft)` | `rgba(0, 0, 0, 0.08)` | `rgba(255, 255, 255, 0.12)` |
| `var(--lg-g-bg-color-black-muted)` | `rgba(0, 0, 0, 0.12)` | `rgba(255, 255, 255, 0.12)` |
| `var(--lg-g-bg-color-black-moderate)` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `var(--lg-g-bg-color-black-default)` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `var(--lg-g-bg-color-black-emphasis)` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `var(--lg-g-bg-color-black-strong)` | `rgba(0, 0, 0, 0.82)` | `rgba(255, 255, 255, 0.82)` |
| `var(--lg-g-bg-color-black-intense)` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `var(--lg-g-bg-color-primary-translucent-faint)` | `rgba(109, 128, 255, 0.03)` | `rgba(109, 128, 255, 0.03)` |
| `var(--lg-g-bg-color-primary-translucent-subtle)` | `rgba(109, 128, 255, 0.06)` | `rgba(255, 255, 255, 0.06)` |
| `var(--lg-g-bg-color-primary-translucent-soft)` | `rgba(109, 128, 255, 0.08)` | `rgba(109, 128, 255, 0.12)` |
| `var(--lg-g-bg-color-primary-translucent-muted)` | `rgba(109, 128, 255, 0.12)` | `rgba(109, 128, 255, 0.12)` |
| `var(--lg-g-bg-color-primary-muted)` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `var(--lg-g-bg-color-primary-low)` | `#6D80FF` | `#2F37C7` |
| `var(--lg-g-bg-color-primary-default)` | `#495DFF` | `#3B47F2` |
| `var(--lg-g-bg-color-primary-emphasis)` | `#3B47F2` | `#3B47F2` |
| `var(--lg-g-bg-color-warning-translucent-ghost)` | `rgba(255, 119, 0, 0)` | `rgba(255, 119, 0, 0.03)` |
| `var(--lg-g-bg-color-warning-translucent-faint)` | `rgba(255, 119, 0, 0.03)` | `rgba(255, 119, 0, 0.08)` |
| `var(--lg-g-bg-color-warning-translucent-subtle)` | `rgba(255, 119, 0, 0.06)` | `rgba(255, 119, 0, 0.08)` |
| `var(--lg-g-bg-color-warning-translucent-soft)` | `rgba(255, 119, 0, 0.08)` | `rgba(255, 119, 0, 0.12)` |
| `var(--lg-g-bg-color-warning-translucent-muted)` | `rgba(255, 119, 0, 0.12)` | `rgba(255, 119, 0, 0.12)` |
| `var(--lg-g-bg-color-warning-ghost)` | `#FFF7F0` | `#FFF7F0` |
| `var(--lg-g-bg-color-warning-faint)` | `#FFF5EC` | `#FFF5EC` |
| `var(--lg-g-bg-color-warning-default)` | `#FF7700` | `#DD6301` |
| `var(--lg-g-bg-color-danger-translucent-ghost)` | `rgba(255, 41, 59, 0)` | `rgba(255, 41, 59, 0.03)` |
| `var(--lg-g-bg-color-danger-translucent-faint)` | `rgba(255, 41, 59, 0.03)` | `rgba(255, 41, 59, 0.08)` |
| `var(--lg-g-bg-color-danger-translucent-subtle)` | `rgba(255, 41, 59, 0.06)` | `rgba(255, 41, 59, 0.08)` |
| `var(--lg-g-bg-color-danger-translucent-soft)` | `rgba(255, 41, 59, 0.08)` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-bg-color-danger-translucent-muted)` | `rgba(255, 41, 59, 0.12)` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-bg-color-danger-ghost)` | `#FFF5F5` | `#FFF5F5` |
| `var(--lg-g-bg-color-danger-faint)` | `#FFF0F1` | `rgba(255, 41, 59, 0.08)` |
| `var(--lg-g-bg-color-danger-faint-dark)` | `#FFF0F1` | `#FFF0F1` |
| `var(--lg-g-bg-color-danger-muted)` | `#FF9EA6` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-bg-color-danger-low)` | `#FF293B` | `#FF293B` |
| `var(--lg-g-bg-color-danger-default)` | `#F12234` | `#DA0B20` |
| `var(--lg-g-bg-color-danger-emphasis)` | `#DA0B20` | `#DA0B20` |
| `var(--lg-g-bg-color-success-translucent-transparent)` | `rgba(8, 204, 80, 0)` | `rgba(8, 204, 80, 0.03)` |
| `var(--lg-g-bg-color-success-translucent-faint)` | `rgba(8, 204, 80, 0.03)` | `rgba(8, 204, 80, 0.08)` |
| `var(--lg-g-bg-color-success-translucent-soft)` | `rgba(8, 204, 80, 0.08)` | `rgba(8, 204, 80, 0.08)` |
| `var(--lg-g-bg-color-success-ghost)` | `#F7FFF8` | `#F7FFF8` |
| `var(--lg-g-bg-color-success-faint)` | `#EEFFF0` | `rgba(8, 204, 80, 0.03)` |
| `var(--lg-g-bg-color-success-faint-dark)` | `#EEFFF0` | `#222428` |
| `var(--lg-g-bg-color-success-default)` | `#04B545` | `#04B545` |
| `var(--lg-g-bg-color-blue-translucent-transparent)` | `rgba(77, 137, 255, 0)` | `rgba(77, 137, 255, 0.03)` |
| `var(--lg-g-bg-color-blue-translucent-faint)` | `rgba(77, 137, 255, 0.03)` | `rgba(77, 137, 255, 0.12)` |
| `var(--lg-g-bg-color-blue-translucent-soft)` | `rgba(77, 137, 255, 0.08)` | `rgba(77, 137, 255, 0.08)` |
| `var(--lg-g-bg-color-blue-ghost)` | `#F7FBFF` | `#F7FBFF` |
| `var(--lg-g-bg-color-blue-faint)` | `#F2F7FF` | `rgba(77, 137, 255, 0.12)` |
| `var(--lg-g-bg-color-blue-faint-dark)` | `#F2F7FF` | `#222428` |
| `var(--lg-g-bg-color-blue-default)` | `#2970FF` | `#155BE8` |
| `var(--lg-g-bg-color-amber-translucent-subtle)` | `rgba(255, 178, 0, 0.06)` | `rgba(255, 178, 0, 0.06)` |
| `var(--lg-g-bg-color-amber-translucent-soft)` | `rgba(255, 178, 0, 0.08)` | `rgba(255, 178, 0, 0.08)` |
| `var(--lg-g-bg-color-amber-translucent-muted)` | `rgba(255, 178, 0, 0.12)` | `rgba(255, 178, 0, 0.12)` |
| `var(--lg-g-bg-color-amber-faint)` | `#FFFDEA` | `rgba(255, 178, 0, 0.08)` |
| `var(--lg-g-bg-color-amber-faint-dark)` | `#FFFDEA` | `#282520` |
| `var(--lg-g-bg-color-amber-default)` | `#E28800` | `#E28800` |
| `var(--lg-g-bg-color-teal-translucent-soft)` | `rgba(0, 229, 229, 0.08)` | `rgba(0, 229, 229, 0.08)` |
| `var(--lg-g-bg-color-teal-default)` | `#00BFB8` | `#00BFB8` |
| `var(--lg-g-bg-color-purple-translucent-soft)` | `rgba(143, 64, 255, 0.08)` | `rgba(143, 64, 255, 0.08)` |
| `var(--lg-g-bg-color-purple-faint)` | `#F9F5FF` | `rgba(143, 64, 255, 0.12)` |
| `var(--lg-g-bg-color-purple-default)` | `#7F2AF3` | `#7F2AF3` |
| `var(--lg-g-bg-color-yellow-translucent-soft)` | `rgba(255, 229, 0, 0.08)` | `rgba(255, 229, 0, 0.08)` |
| `var(--lg-g-bg-color-cyan-translucent-soft)` | `rgba(0, 163, 244, 0.08)` | `rgba(0, 163, 244, 0.08)` |
| `var(--lg-g-bg-color-cyan-default)` | `#0083D4` | `#0083D4` |
| `var(--lg-g-bg-color-pink-translucent-soft)` | `rgba(255, 36, 109, 0.08)` | `rgba(255, 36, 109, 0.08)` |
| `var(--lg-g-bg-color-pink-default)` | `#ED1165` | `#ED1165` |
| `var(--lg-g-bg-color-fuchsia-faint)` | `#FFF2FC` | `rgba(248, 88, 208, 0.12)` |
| `var(--lg-g-bg-color-fuchsia-faint-dark)` | `#FFF2FC` | `#272326` |
| `var(--lg-g-bg-color-emerald-faint)` | `#EBFEF7` | `rgba(8, 204, 80, 0.12)` |
| `var(--lg-g-bg-color-indigo-faint)` | `#F5F6FF` | `rgba(81, 85, 246, 0.12)` |
| `var(--lg-g-bg-color-indigo-faint-dark)` | `#F5F6FF` | `#222327` |
| `var(--lg-g-bg-color-gray-subtle)` | `#F7F8FA` | `#F7F8FA` |
| `var(--lg-g-bg-color-emerald-translucent-soft)` | `rgba(8, 199, 135, 0.08)` | `rgba(8, 199, 135, 0.08)` |
| `var(--lg-g-bg-color-emerald-default)` | `#009D72` | `#009D72` |
| `var(--lg-g-bg-color-lime-translucent-soft)` | `rgba(116, 215, 11, 0.08)` | `rgba(116, 215, 11, 0.08)` |
| `var(--lg-g-bg-color-lime-default)` | `#5FBA04` | `#5FBA04` |
| `var(--lg-g-bg-color-indigo-translucent-soft)` | `rgba(81, 85, 246, 0.08)` | `rgba(81, 85, 246, 0.08)` |
| `var(--lg-g-bg-color-indigo-default)` | `#4343F5` | `#4343F5` |
| `var(--lg-g-bg-color-violet-translucent-soft)` | `rgba(120, 88, 249, 0.08)` | `rgba(120, 88, 249, 0.08)` |
| `var(--lg-g-bg-color-violet-default)` | `#572FF7` | `#572FF7` |
| `var(--lg-g-bg-color-fuchsia-translucent-soft)` | `rgba(248, 88, 208, 0.08)` | `rgba(248, 88, 208, 0.08)` |
| `var(--lg-g-bg-color-fuchsia-default)` | `#ED1DB9` | `#ED1DB9` |
| `var(--lg-g-bg-color-page-default)` | `#F7F7FA` | `#121214` |
| `var(--lg-g-bg-color-white)` | `#FAFAFA` | `#191A1B` |
| `var(--lg-g-bg-color-navigation)` | `#F1F1F6` | `#19191B` |
| `var(--lg-g-bg-color-white-tabs)` | `rgba(255, 255, 255, 0.64)` | `rgba(255, 255, 255, 0.08)` |
| `var(--lg-g-bg-color-white-default)` | `rgba(255, 255, 255, 0.46)` | `rgba(0, 0, 0, 0.46)` |
| `var(--lg-g-bg-color-success-translucent-subtle)` | `rgba(8, 204, 80, 0.06)` | `rgba(8, 204, 80, 0.08)` |
| `var(--lg-g-bg-color-blue-translucent-subtle)` | `rgba(77, 137, 255, 0.06)` | `rgba(77, 137, 255, 0.08)` |
| `var(--lg-g-bg-color-blue-translucent-muted)` | `rgba(77, 137, 255, 0.12)` | `rgba(77, 137, 255, 0.28)` |
| `var(--lg-g-bg-color-table-default)` | `#F9F9F9` | `#252526` |
| `var(--lg-g-bg-color-white-bg1)` | `#FFFFFF` | `rgba(255, 255, 255, 0.04)` |
| `var(--lg-g-bg-color-white-bg2)` | `rgba(255, 255, 255, 0.82)` | `rgba(255, 255, 255, 0.06)` |
| `var(--lg-g-bg-color-white-bg3)` | `#FFFFFF` | `rgba(255, 255, 255, 0.06)` |
| `var(--lg-g-bg-color-white-tabs2)` | `rgba(255, 255, 255, 0.82)` | `rgba(255, 255, 255, 0.12)` |
| `var(--lg-g-bg-color-black-people)` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.18)` |
| `var(--lg-g-bg-color-black-translucent-soft)` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.08)` |
| `var(--lg-g-bg-color-black-translucent-muted)` | `rgba(0, 0, 0, 0.02)` | `rgba(255, 255, 255, 0.06)` |
| `var(--lg-g-bg-color-color)` | `#E4EEFF` | `#E4EEFF` |

## 边框色 border（border-color / outline）（61）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `var(--lg-g-border-color-black-faint)` | `rgba(0, 0, 0, 0.03)` | `rgba(255, 255, 255, 0.03)` |
| `var(--lg-g-border-color-black-dim)` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.04)` |
| `var(--lg-g-border-color-black-subtle)` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.03)` |
| `var(--lg-g-border-color-black-soft)` | `rgba(0, 0, 0, 0.08)` | `rgba(255, 255, 255, 0.12)` |
| `var(--lg-g-border-color-black-muted)` | `rgba(0, 0, 0, 0.12)` | `rgba(255, 255, 255, 0.18)` |
| `var(--lg-g-border-color-black-moderate)` | `rgba(0, 0, 0, 0.18)` | `rgba(255, 255, 255, 0.28)` |
| `var(--lg-g-border-color-black-emphasis)` | `rgba(0, 0, 0, 0.64)` | `rgba(255, 255, 255, 0.64)` |
| `var(--lg-g-border-color-black-intense)` | `rgba(0, 0, 0, 0.94)` | `rgba(255, 255, 255, 0.94)` |
| `var(--lg-g-border-color-primary-soft)` | `#B7C1FF` | `rgba(109, 128, 255, 0.28)` |
| `var(--lg-g-border-color-primary-low)` | `#6D80FF` | `#6D80FF` |
| `var(--lg-g-border-color-primary-default)` | `#495DFF` | `#495DFF` |
| `var(--lg-g-border-color-primary-emphasis)` | `#3B47F2` | `#3B47F2` |
| `var(--lg-g-border-color-warning-translucent-soft)` | `rgba(255, 119, 0, 0.08)` | `rgba(255, 119, 0, 0.12)` |
| `var(--lg-g-border-color-warning-subtle)` | `#FFE8D6` | `#964009` |
| `var(--lg-g-border-color-warning-default)` | `#FF7700` | `#FF7700` |
| `var(--lg-g-border-color-danger-translucent-soft)` | `rgba(255, 41, 59, 0.08)` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-border-color-danger-subtle)` | `#FFE0E3` | `#991519` |
| `var(--lg-g-border-color-danger-muted)` | `#FF9EA6` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-border-color-danger-low)` | `#FF293B` | `rgba(255, 41, 59, 0.46)` |
| `var(--lg-g-border-color-danger-default)` | `#F12234` | `rgba(255, 41, 59, 0.28)` |
| `var(--lg-g-border-color-danger-emphasis)` | `#DA0B20` | `#DA0B20` |
| `var(--lg-g-border-color-success-translucent-soft)` | `rgba(8, 204, 80, 0.08)` | `rgba(8, 204, 80, 0.12)` |
| `var(--lg-g-border-color-success-subtle)` | `#DBFFE1` | `#0C5B31` |
| `var(--lg-g-border-color-success-default)` | `#04B545` | `#04B545` |
| `var(--lg-g-border-color-blue-translucent-soft)` | `rgba(77, 137, 255, 0.08)` | `rgba(77, 137, 255, 0.12)` |
| `var(--lg-g-border-color-blue-subtle)` | `#E4EEFF` | `#183F96` |
| `var(--lg-g-border-color-blue-default)` | `#2970FF` | `#2970FF` |
| `var(--lg-g-border-color-black-default)` | `rgba(0, 0, 0, 0.46)` | `rgba(255, 255, 255, 0.46)` |
| `var(--lg-g-border-color-warning-translucent-muted)` | `rgba(255, 119, 0, 0.12)` | `rgba(255, 119, 0, 0.12)` |
| `var(--lg-g-border-color-danger-translucent-muted)` | `rgba(255, 41, 59, 0.12)` | `rgba(255, 41, 59, 0.12)` |
| `var(--lg-g-border-color-success-translucent-muted)` | `rgba(8, 204, 80, 0.12)` | `rgba(8, 204, 80, 0.12)` |
| `var(--lg-g-border-color-blue-translucent-default)` | `rgba(77, 137, 255, 0.12)` | `rgba(77, 137, 255, 0.12)` |
| `var(--lg-g-border-color-amber-default)` | `#E28800` | `#E28800` |
| `var(--lg-g-border-color-teal-default)` | `#00BFB8` | `#00BFB8` |
| `var(--lg-g-border-color-emerald-default)` | `#009D72` | `#009D72` |
| `var(--lg-g-border-color-lime-default)` | `#5FBA04` | `#5FBA04` |
| `var(--lg-g-border-color-cyan-default)` | `#0083D4` | `#0083D4` |
| `var(--lg-g-border-color-purple-default)` | `#7F2AF3` | `#7F2AF3` |
| `var(--lg-g-border-color-indigo-default)` | `#4343F5` | `#4343F5` |
| `var(--lg-g-border-color-violet-default)` | `#572FF7` | `#572FF7` |
| `var(--lg-g-border-color-fuchsia-default)` | `#ED1DB9` | `#ED1DB9` |
| `var(--lg-g-border-color-pink-default)` | `#ED1165` | `#ED1165` |
| `var(--lg-g-border-color-black-stroke)` | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.08)` |
| `var(--lg-g-border-color-warning-muted)` | `#FFBE90` | `#BA5002` |
| `var(--lg-g-border-color-success-muted)` | `#7AEB9C` | `#0C5B31` |
| `var(--lg-g-border-color-white-heavy)` | `#FFFFFF` | `#FFFFFF` |
| `var(--lg-g-border-color-primary-translucent-moderate)` | `rgba(109, 128, 255, 0.28)` | `rgba(109, 128, 255, 0.28)` |
| `var(--lg-g-border-color-warning-translucent-moderate)` | `rgba(255, 119, 0, 0.28)` | `rgba(255, 119, 0, 0.28)` |
| `var(--lg-g-border-color-danger-translucent-moderate)` | `rgba(255, 41, 59, 0.28)` | `rgba(255, 41, 59, 0.28)` |
| `var(--lg-g-border-color-success-translucent-moderate)` | `rgba(8, 204, 80, 0.28)` | `rgba(8, 204, 80, 0.28)` |
| `var(--lg-g-border-color-blue-translucent-moderate)` | `rgba(77, 137, 255, 0.28)` | `rgba(77, 137, 255, 0.28)` |
| `var(--lg-g-border-color-amber-translucent-moderate)` | `rgba(255, 178, 0, 0.28)` | `rgba(255, 178, 0, 0.28)` |
| `var(--lg-g-border-color-teal-translucent-moderate)` | `rgba(0, 229, 229, 0.28)` | `rgba(0, 229, 229, 0.28)` |
| `var(--lg-g-border-color-emerald-translucent-moderate)` | `rgba(8, 199, 135, 0.28)` | `rgba(8, 199, 135, 0.28)` |
| `var(--lg-g-border-color-lime-translucent-moderate)` | `rgba(116, 215, 11, 0.28)` | `rgba(116, 215, 11, 0.28)` |
| `var(--lg-g-border-color-cyan-translucent-moderate)` | `rgba(0, 163, 244, 0.28)` | `rgba(0, 163, 244, 0.28)` |
| `var(--lg-g-border-color-purple-translucent-moderate)` | `rgba(143, 64, 255, 0.28)` | `rgba(143, 64, 255, 0.28)` |
| `var(--lg-g-border-color-indigo-translucent-moderate)` | `rgba(81, 85, 246, 0.28)` | `rgba(81, 85, 246, 0.28)` |
| `var(--lg-g-border-color-violet-translucent-moderate)` | `rgba(120, 88, 249, 0.28)` | `rgba(120, 88, 249, 0.28)` |
| `var(--lg-g-border-color-fuchsia-translucent-moderate)` | `rgba(248, 88, 208, 0.28)` | `rgba(248, 88, 208, 0.28)` |
| `var(--lg-g-border-color-pink-translucent-moderate)` | `rgba(255, 36, 109, 0.28)` | `rgba(255, 36, 109, 0.28)` |

## 其他（4）

| Token | 亮色 | 暗色 |
|-------|------|------|
| `var(--lg-g-shadow-color-black-subtle)` | `rgba(0, 0, 0, 0.03)` | `rgba(0, 0, 0, 0.12)` |
| `var(--lg-g-shadow-color-black-muted)` | `rgba(0, 0, 0, 0.08)` | `rgba(0, 0, 0, 0.08)` |
| `var(--lg-g-shadow-color-moderate)` | `rgba(0, 0, 0, 0.18)` | `rgba(0, 0, 0, 0.18)` |
| `var(--lg-g-shadow-color-black-large)` | `rgba(0, 0, 0, 0.12)` | `rgba(0, 0, 0, 0.12)` |
