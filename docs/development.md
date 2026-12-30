# 开发指南

[返回首页](../README.md) · [使用指南](guide.md) · [商店文案](store.md)

## 开发与验证

扩展可直接加载 [extension](../extension) 目录。测试使用 Node.js 22.12 或更高版本，打包需要 Python 3。

```sh
npm install
npm test
npx playwright install --no-shell chromium
npm run test:extension
npm run userscript
npm run test:userscript
python tools/package.py
python tools/package_site.py
npm run test:site
```

`npm run art` 重新生成图标与插画。`tools/package.py` 将扩展文件打包到 `dist`，校验 ZIP 根目录的清单和各文件内容。

集成测试使用独立临时浏览器配置和本机两个 HTTP 来源，覆盖手势、设置、文件内容、重名、分类、备注和错误响应。系统目录选择框由浏览器隔离文件系统的真实目录句柄替代，以验证读写与句柄持久化。系统授权对话框、长期授权以及具体社交网站的兼容性仍需实际环境验证。

## 油猴脚本

运行 `npm run userscript` 会将共用的手势、命名、图片备注模块和 [脚本适配代码](../userscript) 合并到 [picdrop.user.js](../site/picdrop.user.js)。这份脚本不依赖远程代码。自动化测试在隔离页面中模拟 GM 接口，不会安装或改动个人浏览器的扩展。

## 介绍页与演示

[介绍页](../site/index.html)是纯静态网页，解压介绍页包后直接打开 `index.html` 即可使用。可在介绍页中下载同目录内的 `picdrop.zip`。页面不需要云服务或外部脚本，未联网时也可播放演示。四段教程纵向排列，滚动到画面时自动播放，离开后暂停。系统开启「减少动态效果」时显示静态画面。演示使用局部放大，原始视频和 WebP 动图均在 [site/media](../site/media) 中。运行 `node tools/readme-demo.cjs` 可用短拖快存动图重新生成 [README 的圆角动图](quick.webp)。

商店链接在 [site/releases.js](../site/releases.js) 中配置。油猴入口指向 [Greasy Fork](https://greasyfork.org/zh-CN/scripts/613840)，禁用 JavaScript 时可从页面同目录安装脚本。Edge 入口在审核期间保持禁用，填入正式商店网址后自动启用。商店文案见 [发布资料](store.md)。

[图标](../tools/picdrop.svg)与练习插画独立绘制。演示使用收藏操作的真实浏览器画面，按教学节奏补充了鼠标位置、点击波纹和停顿。参考 [Eagle 扩展介绍](https://cn.eagle.cool/extensions)分场景演示的思路和 [Nab](https://github.com/theinstantwin/nab) 的聚焦动效。照片来自 [Pexels 许可](https://www.pexels.com/license/)下的摄影作品，未使用 AI 绘图。所有原作链接与署名均列在页面底部的「摄影作品与授权」中。成品页面只包含教程媒体，不提供单独的图库下载。

如需重新制作教程，先将页面署名中的七张照片按数字 ID 命名为 `.test-run/photos/数字ID.jpg`，再用 `node tools/capture.cjs` 在临时浏览器中录制界面状态。运行 `node tools/motion.cjs` 生成视频和动图。需要带 libx264 和 libwebp_anim 的 FFmpeg，可使用 `FFMPEG` 环境变量指定程序。仅打包网站时可以复用现有媒体。

## Edge 商店素材

使用前面的照片目录，在 Windows 上设置环境变量 `PICDROP_BROWSER=msedge`，分别运行 `node tools/capture.cjs` 和 `node tools/capture.cjs --english`。然后运行 `node tools/store-assets.cjs`，根据实际界面和[发布资料](store.md)生成两种语言的截图、商店说明和图标，输出目录为 `dist/edge`。

## 更新 GitHub Pages

[线上介绍页](https://shiftw041.github.io/PicDrop/)由 `gh-pages` 分支的根目录提供。更新网站时，先打包、测试并在 `main` 提交 `site/` 下的文件，再从仓库根目录运行以下命令。

```sh
git subtree push --prefix=site origin gh-pages
```

可在 [Actions](https://github.com/shiftw041/PicDrop/actions) 查看部署结果。仅更新 README 或文档无需部署网站。

## 授权

图兜原创代码以 [MIT 许可证](../LICENSE) 发布。第三方拼音表保留[原作者的许可证和署名](../extension/pinyin-data.js)。演示中的摄影作品适用各自原始授权，不在项目代码许可证范围内。
