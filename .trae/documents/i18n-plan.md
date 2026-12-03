# 全站国际化方案（zh-CN / zh-TW / en / fr / ja）

## Context

站点目前所有界面文案均为硬编码中文，用户希望整套程序支持简体中文、繁体中文、英语、法语、日语。已确认的边界：

- **仅翻译界面文案**；词库 7,266 条中文释义、运势签文数据、别墅 PLAN 房间数据、FC 游戏名等数据内容保持原样。
- 首次访问按浏览器语言匹配，匹配不到回退 `zh-CN`；用户手动选择后持久化。
- 语言切换器放在**页脚**。
- 不改现有 hash 路由，不把语言写进 URL，仅 `localStorage` 持久化。

目标：切换语言后，导航、页面标题、工具列表、各工具页界面、朗读设置、通知与页脚即时更新，刷新后保持。

## 一、i18n 基础设施（新增 `src/i18n/`）

零依赖、静态打包（体积约 30–40KB gzip，无需改 PWA 缓存策略）。

```
src/i18n/
  types.ts          # Locale、LOCALE_OPTIONS、MessageKey
  store.ts          # 当前 locale 单例、检测、持久化、订阅
  index.ts          # t()、useI18n()、interpolate
  messages/
    zh-CN.ts        # 真源，as const
    zh-TW.ts en.ts fr.ts ja.ts   # Record<MessageKey, string>
```

- **类型安全**：`zh-CN.ts` 的扁平对象为真源，`MessageKey = keyof typeof zhCN`；其余语言声明 `const dict: Record<MessageKey, string>`，缺 key / 多 key 都会编译报错。
- **插值**：`t('fc.slot', { n: 3 })`，内部替换 `{n}`；无参数时直接返回。
- **取词**：`t` 在调用时读取当前 locale，因此 `notify.ts`、`utils/tts.ts`、FC `core/*.ts` 等非组件模块可直接 `import { t }`；禁止在模块顶层求值。
- **响应式**：`store.ts` 维护 `listeners: Set<() => void>`；`useI18n()` 用 `useState(getLocale)` + `useEffect(subscribe)`（Preact 11 无 `useSyncExternalStore`），返回 `{ locale, setLocale, t }`。
- **持久化与检测**（`initLocale()`，在 `main.tsx` 的 `render()` 之前同步调用）：
  1. 读 `localStorage['tia-locale']` 并校验合法值；
  2. 否则遍历 `navigator.languages`：`zh-Hant/zh-TW/zh-HK/zh-MO → zh-TW`，`zh* → zh-CN`，`fr* → fr`，`ja* → ja`，`en* → en`；
  3. 兜底 `zh-CN`；
  4. 同步设置 `document.documentElement.lang`。
- `setLocale()`：写 storage、更新 `dir` 无关的 `<html lang>`、通知订阅者。

## 二、应用外壳改造

1. [src/main.tsx](file:///workspace/src/main.tsx)：render 前 `initLocale()`。
2. [src/layout/router.ts](file:///workspace/src/layout/router.ts)：`title` 改为 `titleKey: MessageKey`（22 条路由）。
3. [src/layout/index.tsx](file:///workspace/src/layout/index.tsx)：
   - `titleList` 改存 key；抽 `syncTitle(url)` = `document.title = t(key)`；
   - 挂载时调用一次；`useEffect([locale, router.url])` 再调用，覆盖同路由切语言。
4. [src/components/NavBar.tsx](file:///workspace/src/components/NavBar.tsx)：`MenuList` 改为 `{ titleKey, path }`，渲染时 `t(titleKey)`；朗读按钮 `title/aria-label` 用 key。
5. [src/views/modules/layout.tsx](file:///workspace/src/views/modules/layout.tsx)：20 项 `t/d` 改为 `tKey/dKey`，组件内渲染时翻译。
6. [src/components/Footer.tsx](file:///workspace/src/components/Footer.tsx)：
   - 三栏标题/文案改 `t()`；
   - 新增语言 `<select>`（选项用本族语名：简体中文 / 繁體中文 / English / Français / 日本語），`aria-label` + 可见 label；
   - 样式加在 `src/index.less` 的 `.footer`：`min-height:44px`，`@media (max-width:640px)` 下独占一行。

## 三、页面文案接入

按域建立 key（估算约 500 个 key × 5 语言）：

| 域 | 内容 | 主要文件 |
|---|---|---|
| `common` / `notify` | 确认/取消/提示、加载失败 | utils/notify.ts、hash-router.tsx |
| `nav` / `router` / `footer` | 导航、22 个页面标题、页脚 | NavBar、router.ts、Footer |
| `modules` | 20 个工具卡片标题与描述 | views/modules/layout.tsx |
| `home` | 欢迎弹窗关闭按钮等 | views/home.tsx |
| `tts` | 模式名/说明/发音人/试听/保存/提示 | TtsSetup、utils/tts.ts |
| `tools` | Base64、JWT、TinyImage、BarCode、地图、GoTo、倒计时、打字机、全景、Rain、Snow、WG/ZDM 等 | 各工具页 |
| `wordTyping` | 选词库/章节、暂停、统计、按钮 | 仅界面；books.ts 书名与 JSON 释义不译 |
| `luck` | 抽签/重新抽取等界面 | 签文数据不译 |
| `villa` | 视角名、开关、提示 | VIEW_NAMES 译；PLAN 房间数据不译 |
| `fc` | 游戏库、存档、手柄、画质音频、金手指、状态栏、Toast | fc/index.tsx + fc/core/*.ts |

要点：

- 所有 `title` / `aria-label` / `placeholder` / `innerHTML` 模板中的中文一并替换。
- `utils/tts.ts` 的 `LOCAL_VOICES` 常量改为 `getLocalVoices()`，音色描述按当前 locale 生成。
- `notify.ts` 的默认标题与默认按钮在 `create()` 内取词。
- 数据内容不译：`word-typing/data/*.json`、`books.ts` 书名、`luck_data.ts`、`villa` 的 `PLAN`、`/tia/dsapi` 的 content/note、FC ROM 名称。

**FC 特殊处理**：先改 `fc/index.tsx` 的静态 JSX（约 70 key，组件重渲染即可更新）；再改 `core/{app,ui,storage,haptics,input,rom}.ts` 的运行时提示与模板（约 150 处），直接调用 `t()`。由于核心 DOM 由命令式代码构建，切换语言时已渲染的动态文本不会自动刷新——接受此限制（页面重新进入即恢复），不做中断游戏的强制重挂载。

## 四、元信息与 PWA

- 语言切换时同步 `document.title` 与 `<html lang>`；`index.html` 保持静态兜底，避免构建期多份入口。
- PWA manifest 的 `lang` 保持 `zh-CN`（构建期静态），不随运行时语言变化；不影响页面内显示。

## 五、实施顺序

1. 新建 `src/i18n/*` 与 5 份语言包（先完成 zh-CN，再 zh-TW/en/fr/ja）。
2. `main.tsx` → `router.ts` → `layout/index.tsx` → `NavBar` → `Footer` + `index.less`。
3. `modules/layout.tsx`、`TtsSetup`、`tts.ts`、`notify.ts`、`home.tsx`、`hash-router.tsx`。
4. 小工具页（base64、jwt、image、map、goto、countdown、typing、panorama、rain/snow 等）。
5. `word-typing`、`DailyLuckCard`、`villa` 界面。
6. `fc/index.tsx` → `fc/core/*`（最大块）。
7. 全量回扫中文，确认仅剩数据内容。

## 六、验证

1. `npx tsc --noEmit`：与基线对比，只允许既有 `map.tsx` AMap 类型错误；无新增错误。
2. `npx vite build`（默认 base）与 `npx vite build --base=/` 均通过。
3. `npx vite preview` 打开 `/home-page/`：
   - 依次切换 5 种语言，检查导航、首页、工具列表、页脚、`document.title`、`<html lang>` 同步变化；
   - 刷新后语言保持；清空 localStorage 后用浏览器语言模拟验证自动匹配与回退；
   - 375px 下页脚语言选择器不溢出。
4. 抽查 Base64、JWT、单词打字、幸运签、别墅、FC：按钮/提示/错误均为对应语言；数据内容（词库释义、签文、房间名、ROM 名）保持中文。
5. 构建产物检查：`grep` 组件层剩余中文，仅出现在允许的数据文件中。

## 风险

- FC `core/*.ts` 带 `@ts-nocheck`，key 拼写错误不会被类型检查捕获，需要人工核对。
- `document.title` 只保留 `syncTitle` 一处赋值，避免初始化与路由切换竞态。
- 语言包静态引入会增加入口体积（约 30–40KB gzip），不影响 PWA 缓存与首屏。
