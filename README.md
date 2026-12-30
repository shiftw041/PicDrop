# 图兜 PicDrop

PicDrop（图兜）是一个浏览器图片中转站。把网页图片拖进图兜，短拖松手存到默认文件夹，继续按住可选分类。支持多图暂存和图片备注，默认在本地处理，不上传图片。

[插件 ZIP](site/picdrop.zip) · [介绍页预览](docs/intro-full.png) · [短拖快存](site/media/quick.webp) · [拖动分类](site/media/drag.webp) · [底部吸附](site/media/dock.webp) · [图片备注](site/media/note.webp)

![短拖一张网页图片，松手保存到默认目录](site/media/quick.webp)

## 安装与更新

1. 下载 [picdrop.zip](site/picdrop.zip) 后完整解压，或直接使用源码中的 [extension 文件夹](extension)。要选的目录里能直接看到 [manifest.json](extension/manifest.json)。
2. 打开 `chrome://extensions` 或 `edge://extensions`，开启开发者模式，点击「加载已解压的扩展程序」或「加载解压缩的扩展」，选上面的目录。[Chrome 安装说明](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)和 [Edge 安装说明](https://learn.microsoft.com/en-ca/microsoft-edge/extensions/getting-started/extension-sideloading)提供了详细步骤。
3. 在首次弹出的小教程里试拖插画。练习只显示结果，不会写入文件。刷新之前打开的网页，就可以开始收图。点击工具栏问号可重看教程。
4. 从旧版「留一张」升级时，请保留原来的加载目录，在原处更新文件，回扩展管理页点「重新加载」，再刷新网页。新版会沿用已设置的保存目录和分类。全新安装默认保存到 `下载/picdrop`。

## 怎么收图

| 操作 | 效果 |
| --- | --- |
| 按住图片，拖出至少 24 像素，快速松手 | 存到默认位置。拖回起点附近、按 Esc 都能取消 |
| 开始拖动后继续按住 350 毫秒 | 展开收图面板。移到目标上松手保存，在面板外松手取消 |
| 拖到「暂存」上松手，或在右键面板点「暂存」 | 图片先放进工具栏的暂存区，之后可统一选择收藏夹并保存 |
| 在图片上点右键 | 点选位置或按 Enter 存入根目录。启用分类后，数字键 1 至 8 对应各个分类 |
| 按住 Shift 再点右键或拖动 | 临时交还网页与浏览器处理 |
| 关闭「短拖快存」 | 开始拖动就显示收图面板 |

拖动、短拖快存和右键收图默认开启。静止按住不会触发保存。工具栏首页可独立开关手势，点齿轮进入偏好设置。

![工具栏](docs/toolbar.png)　![开启分类后选择快存位置](docs/quick-settings.png)

## 多图暂存

打开工具栏里的图兜，选择目标文件夹，点「全部保存」。点缩略图上的 × 可移除单张。开启「保存时备注」后，批量保存可填写统一备注。

暂存区最多容纳 12 张、合计 64 MiB。图片和处理过的原文件名保存在扩展本地，不保留来源网址。保存成功后自动移出，保存失败会留在暂存区。关闭网页或重启浏览器不会清空，卸载扩展前请先保存需要的图片。

![暂存区](docs/staged.png)

## 偏好设置

![偏好设置](docs/preferences.png)　![英文深色模式](docs/dark.png)

- **界面**可选浅色、深色或跟随系统。语言默认跟随浏览器，中文环境显示简体中文，其他环境显示英文，也可以手动选择。
- **弹窗类型**可选鼠标旁的浮窗、[贴近窗口底部的面板](docs/dock.png)或禁用。禁用后，拖出至少 24 像素松手会直接保存，右键恢复原菜单，备注暂停使用。切回浮窗或吸底式后恢复原有开关。
- **分类收藏**默认关闭。开启后可选默认收藏夹，支持新建、修改、排序和移除，最多 8 个。第一次使用分类才会在保存位置下创建同名目录。改名、移除只影响今后的保存。关闭分类时，短拖保存到根目录，已有分类会保留。
- **保存时备注**默认关闭。开启后手动选择目标时可输入 500 个字符以内的[备注](docs/note.png)，Enter 保存，Shift + Enter 换行，Esc 取消整个操作。短拖快存跳过备注。
- **图片命名**默认保留原名，无法识别原名时自动命名。也可选「自动命名」或「日期时间」。重名时保留已有文件。
- **存储路径**在工具栏底部。点击当前路径打开[完整设置](docs/options.png)。可填最多四层的下载子目录，例如 `picdrop/旅行`，留空表示浏览器的下载根目录。也可点击「选择文件夹」授权其他目录。浏览器只提供目录名和访问句柄，权限失效时需重新授权，扩展不会自动换到另一个目录。

普通下载由浏览器管理，可能受浏览器询问保存位置、下载策略和其他扩展影响。已授权的本地文件夹直接写入，不会进入浏览器的下载记录。还可查看[首次练习](docs/welcome.png)、[拖动高亮](docs/drag.png)和[深色收图面板](docs/dark-menu.png)。

## 自动命名

例如 `Photography_20261230142605_001.jpg`，由实际目标文件夹名、本地年月日时分秒和序号组成。每个文件夹每天从 001 开始，连续收图和批量保存依次递增。预览不占号，取消或失败可能跳号。

常用分类按内置词表转成英文，例如「摄影」转为 `Photography`。其他中文使用 [tiny-pinyin](https://github.com/creeperyang/pinyin) 的本地拼音表，已有英文字母和数字保留。只改文件名，不改文件夹名。

## 备注保存到哪里

填写内容后，图兜将备注直接写入 JPG、PNG 和 WebP 的 [XMP 用户备注](https://developer.adobe.com/xmp/docs/xmp-namespaces/exif/) 字段，保留原有图像编码。可以通过支持 XMP 的软件查看。在 Windows 上也可查看文件属性的「详细信息」，显示情况取决于格式和系统的解码器。[微软的备注字段说明](https://learn.microsoft.com/en-us/windows/win32/wic/-wic-photoprop-system-comment)列出了 JPEG 的字段读取顺序。

**嵌入的备注会随图片文件一起分享**，部分网站重新处理图片时会移除元数据。遇到已有备注、不支持的格式或无法安全合并的元数据时，图兜保留原图并提示备注未写入。不会另存文本文件。

## 支持范围和隐私

- 图兜处理普通网页主框架中已加载的图片，使用 `img.currentSrc`，兼容部分 Blob 和内嵌图片。保存时按文件头识别 JPEG、PNG、WebP、GIF、AVIF 和 BMP，单张上限 24 MiB。默认原样保存文件。嵌入备注会改变文件的元数据和大小，图像不会二次压缩。实际清晰度受网页提供的资源限制。
- HTTP 和 HTTPS 站点权限用于响应收图手势、显示界面和读取选中的图片。可在扩展管理页缩小授权范围，图片所在页面和图片服务器的访问都可能受影响。网络图片保存时可能需要再次请求图片地址，扩展不附带账户凭据或来源页地址。
- `storage` 保存偏好和分类，授权目录句柄、暂存图片和每个目录的命名序号保存在扩展自己的 IndexedDB 中。`offscreen` 负责检查格式和处理文件，`downloads` 负责浏览器下载。没有统计脚本或开发者服务器。浏览器会正常记录普通下载。
- 浏览器内置页面、扩展商店、跨框架图片、CSS 背景、画布和视频不在本版支持范围。部分站点会拦截手势或拒绝重新请求，遇到登录页等非图片内容会中止保存。只在获准的网站和图片上使用。未针对特定平台做访问限制绕过或批量采集。
- 交互参考 [Eagle](https://cn.eagle.cool/extensions) 和 [Nab](https://github.com/theinstantwin/nab)，代码、[图标](tools/picdrop.svg)及练习插画均独立实现。

## 开发与验证

日常使用直接加载 `extension`。开发环境可使用 Node.js 22.12 或更高版本，运行以下命令。

```sh
npm install
npm test
npx playwright install --no-shell chromium
npm run test:extension
python tools/package.py
python tools/package_site.py
npm run test:site
```

`npm run art` 重新生成图标与插画。`tools/package.py` 将扩展文件打包到 `dist`，校验 ZIP 根目录的清单和各文件内容。

集成测试使用独立临时浏览器配置和本机两个 HTTP 来源，覆盖手势、设置、文件内容、重名、分类、备注和错误响应。系统目录选择框由浏览器隔离文件系统的真实目录句柄替代，以验证读写与句柄持久化。系统授权对话框、长期授权以及具体社交网站的兼容性仍需实际环境验证。

## 介绍页和演示素材

[介绍页](site/index.html)是纯静态网页，解压介绍页包后直接打开 `index.html` 即可使用。可在介绍页中下载同目录内的 `picdrop.zip`。页面不需要云服务或外部脚本，未联网时也可播放演示。四段教程纵向排列，滚动到画面时自动播放，离开后暂停。系统开启「减少动态效果」时显示静态画面。演示使用局部放大，原始视频和 WebP 动图均在 [site/media](site/media) 中。

Edge 扩展商店和油猴脚本的地址统一配置在 [site/releases.js](site/releases.js)。留空时显示待发布状态，填入正式 HTTPS 地址后对应入口自动启用。商店文案见 [docs/store.md](docs/store.md)。

演示使用收藏操作的真实浏览器画面，按教学节奏补充了鼠标位置、点击波纹和停顿。参考 [Eagle 扩展介绍](https://cn.eagle.cool/extensions)分场景演示的思路和 [Nab](https://github.com/theinstantwin/nab) 的聚焦动效。照片来自 [Pexels 许可](https://www.pexels.com/license/)下的摄影作品，未使用 AI 绘图。所有原作链接与署名均列在页面底部的「摄影作品与授权」中。成品页面只包含教程媒体，不提供单独的图库下载。

如需重新制作教程，先将页面署名中的七张照片按数字 ID 命名为 `.test-run/photos/数字ID.jpg`，再用 `node tools/capture.cjs` 在临时浏览器中录制界面状态。运行 `node tools/motion.cjs` 生成视频和动图。需要带 libx264 和 libwebp_anim 的 FFmpeg，可使用 `FFMPEG` 环境变量指定程序。仅打包网站时可以复用现有媒体。
