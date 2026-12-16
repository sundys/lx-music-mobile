# UI 现代化改造与上游合并记录

- 分支：`master`
- 版本：`v1.10.0`
- 时间：2026-12-12
- 上游：`lyswhut/lx-music-mobile`

本次改造只调整 UI 层与少量必要的交互基础设施，未重写播放器、下载器、搜索、列表、同步与音乐源核心逻辑。合并上游时优先保留上游核心实现，再按本文把 UI 适配层补回。

## 1. 核心原则

1. 所有业务数据仍来自原项目：播放器、歌单、排行榜、搜索、收藏、试听列表、下载器、设置系统。
2. 不修改持久化 key、歌单/列表 ID、设置字段名、下载记录格式与本地目录结构。
3. 新增页面只通过现有 action / selector / service 获取数据。
4. 主题颜色统一从 `src/theme/uiTokens.ts` 派生，不新增主题持久化字段。
5. 全局侧边栏默认隐藏，但原侧边栏页面组件仍保留，便于回退和二次启用。

## 2. 新增文件（上游不存在，合并时通常无冲突）

### 主题与基础 UI

- `src/theme/uiTokens.ts`
- `src/components/ui/GlassSurface.tsx`
- `src/components/ui/PillSearchBar.tsx`
- `src/components/ui/SectionHeader.tsx`
- `src/components/ui/SongRow.tsx`
- `src/components/ui/PlaylistCard.tsx`
- `src/components/ui/MosaicCover.tsx`
- `src/components/ui/EmptyState.tsx`
- `src/components/ui/SongMenu.tsx`

### 页面与全局组件

- `src/screens/Home/Views/Discover/`（发现音乐首页）
- `src/screens/Home/Views/MyMusic/`（我的音乐总览）
- `src/screens/Home/Views/MyPlaylists/`（独立我的歌单页）
- `src/screens/Home/Views/LocalMusic/`（本地音乐聚合页）
- `src/screens/Home/components/FloatingBottomBar.tsx`（Mini Player + 四项导航）
- `src/screens/Home/components/useListCovers.ts`（歌单组合封面）
- `src/screens/Home/Views/Setting/SettingsScreen.tsx`（设置分类首页）
- `src/screens/Home/Views/Setting/categories.tsx`（10 个设置分类映射）
- `src/screens/Home/Views/Setting/nav.ts`（设置深链与返回目标）
- `src/screens/PlayDetail/Vertical/components/QueueModal.tsx`
- `src/screens/PlayDetail/Vertical/components/QualityPopup.tsx`

## 3. 修改的上游文件与合并策略

### 建议保留本 Fork 版本（UI 层重写）

| 文件 | 说明 |
|---|---|
| `src/screens/Home/Vertical/Main.tsx` | 首页 PagerView 收敛为首页/搜索/我的音乐/下载四页；歌单广场、排行榜、设置改为入口覆盖页 |
| `src/screens/Home/Vertical/index.tsx` | 全局悬浮底栏；页面全屏、底栏覆盖内容 |
| `src/screens/Home/Vertical/Content.tsx` | 移除全局 DrawerLayout，隐藏旧侧边栏 |
| `src/screens/Home/Vertical/Header.tsx` | 移除侧边栏菜单按钮，保留页面标题 |
| `src/screens/Home/Horizontal/index.tsx` | 移除横向侧边栏 Aside，改用悬浮底栏 |
| `src/screens/Home/Horizontal/Header.tsx` | 隐藏旧抽屉按钮 |
| `src/screens/Home/Views/Download/index.js` | 下载管理三分类、任务归一化、暂停/继续/重试、全部暂停/恢复 |
| `src/screens/PlayDetail/Vertical/index.tsx` | 封面/歌词区域、固定封面高度、返回封面 |
| `src/screens/PlayDetail/Vertical/Pic.tsx` | 封面上移与尺寸调整 |
| `src/screens/PlayDetail/Vertical/Lyric.tsx` | 歌词垂直居中与紧凑行距 |
| `src/screens/PlayDetail/Vertical/Player/index.tsx` | 播放器信息、进度、五个控制、音量、下载下拉框 |
| `src/screens/PlayDetail/Vertical/components/Header.tsx` | 播放页顶部栏（返回、播放状态、队列） |
| `src/screens/PlayDetail/components/PlayLine.tsx` | 歌词拖动线位置 40% → 50% |
| `src/screens/Home/Views/Setting/index.tsx` | 设置入口改为分类首页 |
| `src/screens/Home/Views/Setting/settings/Player/index.tsx` | 下载设置从播放设置拆分出去 |

### 必须手工合并（上游核心 + 本地 UI 兼容）

| 文件 | 本地改动 | 合并建议 |
|---|---|---|
| `src/core/music/downloader.ts` | 增加 `paused` 状态、单任务/批量暂停恢复、可选下载音质参数、旧任务 token 防竞态 | 保留上游下载主流程；把暂停/恢复与 quality 参数补到上游最新实现上 |
| `src/event/appEvent.ts` | 新增 `searchKeywordRequested`、`openSettingCategory` | 直接保留事件方法；上游若改事件体系，按新结构补两个事件 |
| `src/config/constant.ts` | `NAV_MENUS` 新增 `nav_home`，默认首页改为 `nav_home` | 保留 `nav_home`；上游新增菜单项时一并保留 |
| `src/store/common/state.ts` | 默认 `navActiveId` / `lastNavActiveId` 为 `nav_home` | 直接保留 |
| `src/config/globalData.ts` / `src/types/app.d.ts` | 新增 `settingCategoryId`、`settingReturnId` | 直接保留这两个瞬时 UI 字段 |
| `src/screens/Home/Views/Search/index.tsx` | 监听 `searchKeywordRequested` 复用原搜索流程 | 保留监听逻辑；上游若重构搜索页，改为调用其搜索入口 |
| `src/components/OnlineList/List.tsx` | 列表底部增加 96 的悬浮底栏留白 | 保留 padding；上游若改 footer，把留白加到新 footer |
| `src/screens/Home/Views/SongList/components/Songlist/List.tsx` | 同上，底部留白 96 | 同上 |
| `src/screens/Home/Views/Mylist/MusicList/List.tsx` | 列表底部留白 100 | 同上 |
| `src/lang/zh-cn.json` / `zh-tw.json` / `en-us.json` | 新增 UI、设置分类、播放器、下载相关文案 | 以 JSON 合并方式解决，确保三语言 key 集合一致 |

## 4. 数据来源与不可破坏的约定

- 首页 Banner / 推荐歌单：`getSongListSetting()` + `core/songlist.getList()`，最新与最热必须**顺序请求**（酷我 SDK 会取消上一个请求）。
- 热门歌曲：`getLeaderboardSetting()` + `core/leaderboard.getListDetail()` 前 5 首。
- 我的音乐：`getListMusics()` 读取 `love`、`default`、用户列表；不新增列表存储。
- 我的歌单：`listState.userList`；封面由歌单内歌曲 `meta.picUrl` 动态组合，仅展示不写回。
- 本地音乐：聚合各列表中 `source === 'local'` 的歌曲；导入复用 `ListImportExport` 原流程。
- 播放器：全部播放状态来自 `store/player`，队列来自 `playerState.playInfo.playerListId` + `getList()`。
- 下载：任务来自 `core/music/downloader.getDownloadTasks()`；页面只做归一化与展示。
- 设置：所有分类仍渲染原设置组件，不复制设置 key 与持久化逻辑。

## 5. 主题与视觉

- 新组件统一使用 `useUiTokens()`，映射到项目已有主题色板。
- 动态背景（`commonState.bgPic`）下底栏使用深色玻璃；普通主题恢复主题玻璃色。
- 未安装原生模糊库，玻璃效果为半透明背景 + 描边 + 阴影，低端设备无需特殊处理。
- 页面底部不再预留实体 spacer，底栏覆盖页面内容；各滚动容器自行保留底部 padding。

## 6. 已知限制

- 横屏播放器仍沿用旧布局（本次重点为竖屏）。
- 歌单没有独立封面字段，统一使用歌曲封面组合图。
- 播放队列的删除仅作用于「稍后播放」；普通列表删除会修改用户歌单，未放入队列 UI。
- 悬浮底栏的活跃标签在旧页面（歌单广场、排行榜、设置）上不高亮，返回四个主页面后恢复。

## 7. 合并后回归检查

1. `npm run lint` / `tsc --noEmit`（注意项目基线已有若干原生类型错误）。
2. 首页四个导航可左右滑动，旧页面不再出现在滑动序列。
3. 首页搜索图标进入原搜索页；设置图标进入设置分类首页。
4. 我的音乐四个入口、收藏歌单、最近播放数据正确。
5. 播放器封面/歌词切换、队列、收藏、音质、音量、下载音质下拉框正常。
6. 下载三分类、暂停/继续/重试、全部暂停/恢复、歌名/歌手显示正常。
7. 设置 10 个分类、下载设置深链及返回下载页正常。
8. 深色 / 浅色 / 动态背景三种状态检查底栏与文字对比度。

## 8. 真机反馈后续修复（2026-12-13）

- 悬浮底栏 `bottom` 从 2 调整为 16，避开系统底部上滑手势。
- 播放页返回动画由“整页向右滑出”改为“整页缩小并淡出到左下角 Mini Player”，仅从首页 Mini Player 进入的播放页使用该动画（`pushPlayDetailScreen` 第三参数 `popToMiniPlayer`）。
- 我的音乐「收藏的歌单」卡片固定为三等分宽度，超长歌名省略显示，避免把「新建歌单」挤出屏幕。
- `useListCovers` 支持优先读取收藏来源歌单的原封面；普通自建歌单仍使用歌曲封面拼图。
- 收藏歌单数量优先使用内存中的 `getListMusicSync()` 立即显示，再异步校正。
- `Mylist/MusicList/ActiveList` 隐藏列表标题与侧边栏入口，仅保留搜索按钮。
- 从「我的歌单」进入某个列表后，返回目标是「我的歌单」页，而不是我的音乐首页。

## 9. 首页横幅轮播（2026-12-13）

- 新增 `src/screens/Home/Views/Discover/BannerCarousel.tsx`：3 个随机最新歌单，3 秒自动轮播，支持手动滑动、指示点。
- `Discover/index.tsx`：
  - 首次加载与每 10 分钟从「歌单-最新」随机取 3 个；
  - 刷新仅在首页可见时检查，切 Tab / 后台不请求；
  - 刷新只请求最新歌单列表 1 次，不重复请求最热/排行榜；
  - 失败保留上一组横幅。
- 新增 `homePagerScrollEnabled` App 事件：在横幅上触摸时临时禁用外层首页 PagerView 横向滑动，避免轮播手势被外层 Tab 翻页抢占。
- 合并上游时保留这两个文件与事件；若上游重写首页 PagerView，需把“横幅触摸时锁外层滑动”的逻辑迁移过去。

## 10. 搜索页改版（2026-12-16，v1.10.2）

### 新增文件

- `src/screens/Home/Views/Search/SearchSettingsButton.tsx`：标题右侧设置按钮 + 下拉面板，面板内为「显示热门搜索」「显示历史搜索记录」两个胶囊开关。

### 修改文件与合并建议

| 文件 | 本地改动 | 合并建议 |
|---|---|---|
| `src/screens/Home/Vertical/Header.tsx` | `nav_search` 标题使用 `search_title_aggregate`、字号 26 加粗；`headerComponents.nav_search` 挂载 `SearchSettingsButton` | 保留搜索页标题与设置按钮挂载；上游若改 Header 结构，把 `SearchSettingsButton` 放进新 Header 右侧 |
| `src/screens/Home/Views/Search/HeaderBar/index.tsx` | 第二行改为胶囊搜索框；音源选择改为图标下拉；右侧挂载 `SearchTypeSelector`；移除原「聚合搜索」文字 | 保留胶囊布局与三个子组件顺序；上游若改搜索输入组件，只替换输入内部，保留外层胶囊与类型切换 |
| `src/screens/Home/Views/Search/SearchTypeSelector.tsx` | 重写为胶囊分段切换按钮，选中态 `tokens.accent`，容器底色 `tokens.accentSoft`，仍调用 `global.app_event.searchTypeChanged` | 保留胶囊样式与事件调用；上游若改搜索类型切换，仅替换外观，保留 `searchTypeChanged` |
| `src/screens/Home/Views/Search/HeaderBar/SearchInput.tsx` | 占位文字颜色改用 `tokens.textMuted` | 可保留，或在上游输入组件上补同样的 placeholder 颜色 |
| `src/components/SourceSelector.tsx` | 新增可选 `icon` / `iconColor` 属性，仅图标模式并固定菜单宽度 | 保留可选属性；默认文字模式行为不变，上游改动该组件时保留 `icon` 分支 |
| `src/components/common/DorpDownMenu.tsx` | 新增可选 `menuWidth` 透传给 `Menu` | 保留该属性，默认行为不变 |
| `src/lang/zh-cn.json` / `zh-tw.json` / `en-us.json` | 新增 `search_title_aggregate`（聚合搜索 / 聚合搜尋 / Aggregated Search） | JSON 合并时确保三语言 key 一致 |

### 数据来源与约束

- 搜索类型仍由原 `SearchTypeSelector` 状态与 `searchTypeChanged` 事件驱动，并读写 `getSearchSetting()` / `saveSearchSetting()`。
- 音源选择仍通过 `SourceSelector` 调用 `onSourceChange`，由 `Search/index.tsx` 保存设置并重新加载列表。
- 两个开关直接调用 `updateSetting({ 'search.isShowHotSearch' / 'search.isShowHistorySearch' })`，与设置页原组件共用同一持久化 key；未新增任何状态或存储。
- `SearchSettingsButton` 的下拉面板基于 `Modal` + 按钮 `measure` 定位，主题色全部取自 `useUiTokens()`；如上游新增原生模糊或弹层库，可替换面板容器但保留设置读写逻辑。

## 11. 首页返回与推荐歌单（2026-12-16）

- `src/screens/Home/Vertical/Main.tsx`：新增 `useBackHandler`，当 `nav_songlist`（歌单广场）/ `nav_top`（排行榜）作为首页「更多」覆盖页显示时，硬件返回键切回 `nav_home`，不再退出应用；`nav_setting` 仍由 `SettingsScreen` 自己的返回处理负责。
- `src/screens/Home/Views/Discover/index.tsx`：
  - 推荐歌单由固定 3 个改为从最热歌单随机取 6 个，按每行 3 个、共 2 行展示（`flexWrap` + `gap`）。
  - 随机池保存在 `hotListRef`，与顶部横幅共用 10 分钟刷新计时（`BANNER_REFRESH_INTERVAL`）：刷新时横幅重新请求最新歌单，推荐歌单在最热歌单池中重新随机取 6 个，不额外请求最热歌单接口。
  - 随机抽取统一由 `pickRandom(list, count)` 完成；初始加载与手动重试也会重新随机。
- 合并上游时保留 `Vertical/Main.tsx` 的返回处理与 `Discover/index.tsx` 的随机/刷新逻辑；若上游重构首页数据加载，将 6 个随机推荐与 10 分钟刷新迁移到新的加载流程。

