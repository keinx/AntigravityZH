# AntigravityZH

> 当前版本：**v2.36.0.0**

面向 **Google Antigravity** 的轻量无侵入增强启动器。双击即用，不修改官方安装文件，不影响官方自动更新，拉起应用后启动器进程立即退出（0 MB 后台常驻内存）。

通过 **AntigravityZH** 启动 Antigravity 后，可在 **设置 → 浏览器下方 →「启动器」**（或顶部菜单 `Antigravity → 启动器设置...`）中一站式配置简体中文汉化、预设主题、自定义皮肤与自定义启动动画。

---

## 效果展示

### 自定义启动动画

[点击观看启动动画演示视频（MP4）](https://catx.top:19003/share/%E5%8F%8D%E9%87%8D%E5%8A%9B.mp4)

### 启动器设置界面（液态琉璃）

![AntigravityZH 启动器设置](docs/settings.jpg)

### 预设主题 + 自定义皮肤

#### 赛博夜行（暗色 · 霓虹 HUD）

![AntigravityZH 赛博夜行主题](docs/theme-cyber.jpg)

#### 像素复古（复古 · 90s 像素）

![AntigravityZH 像素复古主题](docs/theme-pixel.jpg)

#### 原版默认 + 自定义皮肤

![AntigravityZH 主界面效果](docs/preview.jpg)

---

## 核心功能与特性

- **实时界面汉化与按需翻译**
  - 覆盖主界面、原生应用菜单、右键菜单、设置页、配额/用量提示、Git/差异面板、远程控制、反馈表单以及 Swarm 等本地子面板，支持在设置内**实时切换中/英文**，无需重启。
  - 支持**按需自动翻译**插件市场与 MCP 服务描述，内置本地持久化缓存与一键清除功能。
  - 支持导出内置词典自定义覆盖（兼容 Windows 记事本 UTF-8 BOM），自定义词条在下次启动时自动合并并优先覆盖。
- **5 套内置预设主题 + 26 处定制 SVG 图标**
  - 内置 **液态琉璃（Aurora Glass）**、**和纸水墨（Washi Ink）**、**赛博夜行（Cyber Nocturne）**、**森系手账（Botanical Studio）**、**像素复古（Retro Pixel OS）** 5 套完整主题。
  - 支持自动联动原生深/浅色外观，独立开关 26 处 React 安全自定义 SVG 图标与主题矢量氛围背景（启用自定义皮肤时背景自动让位），切回「原版默认」彻底还原无残留。
- **自定义静态图片皮肤**
  - 支持本地 `PNG / JPG / WebP / BMP / AVIF` 图片（最大 20 MB），支持 **背景融合（毛玻璃）** 与 **轻量叠层** 两种模式，以及全窗口 / 主内容区范围、铺满 / 适应 / 拉伸与 5 向对齐。
  - 支持自由调节背景可见度、护眼遮罩浓度、毛玻璃浓度、叠层透明度与模糊度，提供可拖拽**浮窗实时预览**。
  - 停用时 0 后台内存占用、打开设置或启用时按需异步加载；启用时异步后台读取不阻塞冷启动，并在渲染层转换为 Blob URL 降低内存开销。
- **自定义启动动画**
  - 支持本地视频与动图（`MP4 / WebM / MOV / M4V / OGV / GIF / WebP`，最大 200 MB），通过本地环回 HTTP Range 流式播放，不将大文件一次性读入内存。
  - 支持铺满裁切 / 完整适应、加载完成淡出 / 播完动画淡出、最短展示时长、静音与音量调节，并支持在设置页内一键全屏预览（点击或按 `Esc` / 空格关闭）。
- **无侵入架构与极致轻量化**
  - 纯 Go 零第三方依赖编写，Windows 单文件体积仅约 **2.9 MB**（无加壳），内置轻量零反射 JSON 解析器与原始 Deflate 资源包。
  - 启动时仅通过临时 `127.0.0.1` V8 Inspector 注入主进程运行时 Hook，随即恢复执行、关闭调试端口并立即退出，不修改 Antigravity 任何文件，保留原版用量展示与模型菜单交互。

---

## 快速使用

前往右侧 **Releases** 页面，按系统下载对应版本：

| 系统 | 下载文件 | 使用说明 |
|---|---|---|
| Windows (64 位) | `AntigravityZH-windows-amd64.exe` | 双击直接运行 |
| macOS (Apple Silicon M1–M4) | `AntigravityZH-darwin-arm64.dmg` | 打开后拖入「应用程序」 |
| macOS (Intel 芯片) | `AntigravityZH-darwin-amd64.dmg` | 打开后拖入「应用程序」 |

### Windows 用户

1. 下载 `AntigravityZH-windows-amd64.exe`，放到任意文件夹（可发送到桌面快捷方式）。
2. 双击运行即可自动定位并启动 Antigravity（未自动找到时会弹出文件选择框，选一次即可记住路径）。

### macOS 用户

1. 双击打开对应芯片的 `.dmg` 文件，将 `AntigravityZH.app` 拖进 `Applications`（应用程序）。
2. 如首次打开系统提示「无法验证开发者」或「已损坏」，打开「终端」执行一次：
   ```bash
   xattr -cr /Applications/AntigravityZH.app
   ```
3. 之后直接在启动台或「应用程序」中打开 **AntigravityZH** 即可。

### 打开设置面板

启动后，点击 Antigravity 左下角 **设置**，在左侧列表 **「浏览器」** 下方点击 **「启动器」**（或在顶部菜单点击 `Antigravity → 启动器设置...`），即可实时调整所有增强功能。

### 命令行参数

启动器支持以下可选参数，其余未知参数将原样透传给 Antigravity：

- `--export-dict`：将内置中文词典格式化导出到配置目录下的 `dict_zh_cn.json`，编辑后下次启动自动生效。
- `--debug` / `--agzh-debug`：开启调试日志，在运行目录生成 `debug.log`。

---

## 从源码构建与测试

依赖：**Go 1.24+** 与 **Node.js 20+**（仅用于运行前端单元测试与语法校验）。

```bash
# 1. 打包压缩内置运行时脚本与词典（每次修改 assets/*.js 或 dict_zh_cn.json 后需执行）
go generate ./assets

# 2. 运行全部 Go 单元测试与 JS 单元测试
go test ./...
node assets/renderer_i18n_test.js
node assets/renderer_skin_test.js
node assets/renderer_theme_test.js
node assets/renderer_settings_test.js

# 3. 构建 Windows 64 位可执行文件（产物输出至 dist/）
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 \
  go build -trimpath -ldflags="-s -w -H windowsgui" \
  -o dist/AntigravityZH-windows-amd64.exe ./cmd/antigravity-zh

# 4. 构建 macOS .dmg 安装包（需在 macOS 下运行）
./scripts/package-macos.sh arm64
./scripts/package-macos.sh amd64
```

---

## 常见问题

- **如果 Antigravity 已经打开了怎么办？**
  再次运行 AntigravityZH 时会弹窗提示，点击确认即可优雅关闭旧实例并自动通过启动器重启。
- **Antigravity 官方更新后会失效或损坏原版吗？**
  不会损坏原版。启动器不修改任何官方文件，并在启动前自动缓存检测 Electron Fuse 状态；官方更新后直接继续通过启动器打开即可。
- **如何自定义修改某句翻译？**
  在「设置 → 启动器」中点击「导出词典」（或运行 `AntigravityZH --export-dict`），直接编辑导出的 `dict_zh_cn.json`，下次启动自动合并生效。
- **如何恢复纯原版体验？**
  直接打开官方的 Antigravity 图标即可，无需卸载或清理任何文件。
