# 收纳大挑战

移动端旅行收纳小游戏 Demo，纯 HTML、CSS、JavaScript，无需构建或安装依赖。

## 玩法

点击「开始」后，先倒数 3、2、1，物品掉落后启动 30 秒计时。
拖动物品到对应轮廓自动归位；也支持点选物品后点选对应位置。
共 13 组物品，每组 30 分，全部收好得到 390 分。
完成和超时分别显示成功、失败弹窗，支持重新挑战。
首次拖拽后隐藏手指引导，结束后不显示手指。
包含倒数、掉落、落地、收纳、成功及失败等本地合成音效。

此项目仅用于视觉和交互演示，不接入实际发奖服务。

## 本地运行

在本目录运行：

```bash
python3 -m http.server 8080 --directory dist
```

打开 http://localhost:8080/。请使用 HTTP 服务，不要直接双击 HTML，避免浏览器阻止模块和配置加载。

## GitHub Pages 部署

1. 将整个项目上传到 GitHub 仓库的 `main` 分支，保留 `.github/workflows/pages.yml`。
2. 在仓库的 **Settings → Pages → Build and deployment** 将 Source 设为 **GitHub Actions**。
3. 在 **Actions → Deploy game to GitHub Pages → Run workflow** 手动运行首次部署，或推送一次代码。
4. 部署成功后，从工作流或 Pages 设置中打开网站链接。

后续推送到 `main` 会自动更新网站。页面资源使用相对路径，可部署到仓库子路径。

## 文件

- `dist/index.html`：游戏页面。
- `dist/app.js`、`dist/game-logic.js`：交互与规则。
- `dist/audio.js`：Web Audio 音效。
- `dist/config.json`：物品素材、轮廓及坐标。
- `dist/assets/`：页面切图、物品和字体。

字体 Lilita One 的授权文件位于 `dist/assets/LilitaOne-OFL.txt`。
