# Fork 本地定制与合并上游保留清单

本仓库是 `sundys/lx-music-mobile`（上游 `lyswhut/lx-music-mobile`）。
合并上游时，以下定制必须保留。所有本地新增代码都用 `[FORK-QRSCAN]` 等标记注释包裹，冲突时先保上游、再把标记段落补回去。

## 1. 自定义源「扫码导入」（2026-12 新增）

需求：设置 → 自定义源 → 自定义源管理 → 导入 → 扫码导入；扫到 `http`/`https` 开头的二维码后按在线导入流程拉取脚本并导入，导入后停留在自定义源管理弹窗。
仅 Android（iOS 上菜单项隐藏）。

### 新增文件（上游不存在，正常合并不会冲突）

- `android/app/src/main/java/com/lxmusic/mobile/qr/QrScanModule.java`
- `android/app/src/main/java/com/lxmusic/mobile/qr/QrScanPackage.java`
- `android/app/src/main/java/com/lxmusic/mobile/qr/QrCaptureActivity.java`（继承 zxing 的 CaptureActivity，用于固定竖屏）
- `src/utils/nativeModules/qrScan.ts`
- `src/screens/Home/Views/Setting/settings/Basic/UserApiEditModal/ScriptImportScan.tsx`

### 对上游文件的改动（均为纯新增，带 `[FORK-QRSCAN]` 标记）

- `android/app/build.gradle`：dependencies 增加 `com.journeyapps:zxing-android-embedded:4.3.0`
- `android/app/src/main/java/com/lxmusic/mobile/MainApplication.java`：import + `packages.add(new QrScanPackage());`
- `android/app/src/main/AndroidManifest.xml`：`CAMERA` 权限、`uses-feature camera (required=false)`、`.qr.QrCaptureActivity`（`screenOrientation="portrait"`，库默认是 `sensorLandscape`）
- `android/app/proguard-rules.pro`：`-keep class com.google.zxing.** { *; }`、`-keep class com.journeyapps.** { *; }`
- `src/screens/Home/Views/Setting/settings/Basic/UserApiEditModal/ImportBtn.tsx`：菜单项 `scan` + `<ScriptImportScan />`
- `src/lang/zh-cn.json` / `zh-tw.json` / `en-us.json`：`user_api_btn_import_scan` 与 `user_api_scan_*` 文案

### 未改动

`package.json` / `package-lock.json` 未增加任何 npm 依赖，扫码能力全部来自仓库内原生代码 + 一个 Maven 依赖，因此不会引入新的上游同步冲突点。

## 2. UI 现代化改造（v1.10.0，2026-12）

本次改造涉及首页、播放器、我的音乐、我的歌单、下载管理与设置中心的 UI 重构，并新增全局悬浮底栏。
详细的文件清单、数据来源、冲突热点与合并步骤见：

- [UI 现代化改造与上游合并记录](./ui-redesign-merge-notes.md)

需要特别保留的本地 UI 入口：

- `src/screens/Home/Vertical/Main.tsx`：首页只保留四个可滑动页面；歌单广场 / 排行榜 / 设置通过入口覆盖打开。
- `src/screens/Home/Vertical/Content.tsx`：全局侧边栏已隐藏。
- `src/screens/Home/components/FloatingBottomBar.tsx`：Mini Player + 四项导航。
- `src/screens/Home/Views/Setting/SettingsScreen.tsx` / `categories.tsx`：设置分类首页与分类映射。
- `src/screens/Home/Views/Search/SearchSettingsButton.tsx`：搜索页标题右侧设置入口（热门搜索 / 历史搜索开关，复用原设置 key）。
- `src/screens/Home/Views/Search/HeaderBar/index.tsx` / `SearchTypeSelector.tsx`：搜索页胶囊搜索框、图标音源选择与歌曲/歌单胶囊切换。

## 3. 其它既有定制

- `package.json`：版本号跟随上游，`versionCode` 保持本地递增
- `publish/version.json`：整份保留本地
- `com.lxmusic` 包名与 Java 目录、`app.json` 应用名
- `src/utils/version.js` 的 `FORK_OWNER = 'sundys'`
- `src/core/music/downloader.ts` 下载增强
- `.github/workflows/` 下的 `release.yml` / `publish-version-info.yml` / `sync-upstream.yml`
