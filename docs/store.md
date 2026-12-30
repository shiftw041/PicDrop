# 图兜 PicDrop · 发布资料

## Edge 扩展商店

- 分类建议选 Productivity（生产力）
- [产品主页](https://shiftw041.github.io/PicDrop/) · [问题反馈](https://github.com/shiftw041/PicDrop/issues) · [隐私说明](https://github.com/shiftw041/PicDrop/blob/main/docs/privacy.md) · [Privacy](https://github.com/shiftw041/PicDrop/blob/main/docs/privacy.en.md)
- 扩展包使用 [picdrop.zip](https://shiftw041.github.io/PicDrop/picdrop.zip)。图标和商店截图单独上传。
- 扩展名称、短描述和版本由扩展包提供。两种语言分别填写详细介绍。

## 简体中文

图兜 PicDrop 是浏览器里的图片中转站。浏览网页时，按住一张图片轻轻拖动，松手就能存到本地。想选文件夹时，继续按住鼠标，等收图面板出现后再拖到目标位置。

• 短拖快存。默认保存到下载目录下的 picdrop 文件夹，也可以指定其他文件夹。
• 分类收藏。可新建分类，选择跟随鼠标的浮窗或贴在网页底部的面板。
• 多图暂存。跨网页收集最多 12 张图片，选好位置后一起保存。
• 图片备注。保存时把文字写进 JPG、PNG 或 WebP，方便日后查找。分享原文件时也会带上备注。
• 自动命名。保留图片原名，或用文件夹名、日期时间和序号整理。

支持右键收图，按住 Shift 可临时使用网页原有操作。首次安装后可在小教程里练习，练习不会下载文件。

无需注册或安装桌面应用。图片在本地处理，保存时可能再次向原网站请求图片。实际清晰度取决于网页提供的资源。

## English

PicDrop saves web images to a local folder in Microsoft Edge. Drag an image a short distance and release to save it. Keep holding to choose a destination, or right-click an image to open the picker.

• Quick save. Use Downloads/picdrop or choose another folder.
• Folders. Create categories and choose a floating picker or a bottom panel.
• Tray. Collect up to 12 pictures across tabs and save them together.
• Notes. Embed a comment in a JPG, PNG or WebP image. The comment travels with the file when you share it.
• Naming. Keep the original name or use the destination folder, date, time and a sequence number.

Hold Shift to use the website’s usual gestures. Try the practice image in the welcome window without saving a file.

No account or desktop app is needed. PicDrop processes images locally and may request a selected image again from its original host. Image quality depends on the resource provided by the website.

## 用途与权限

**Single purpose**

Save and organize images explicitly selected by the user on web pages into local folders.

**Host access**

The content script detects drag and right-click gestures on ordinary HTTP and HTTPS pages. Image files can be served by a different host. PicDrop reads only the selected resource for saving or staging, without account credentials. No page or image data is sent to a developer server.

**storage**

Remember the user's chosen save location, folders, gestures, language, theme and naming preferences, and refresh the tray count between extension views.

**downloads**

Save the selected images to the user's downloads directory, avoid overwriting existing files and check whether each download completed.

**offscreen**

Read and validate the selected file, process optional embedded notes locally and provide temporary Blob URLs for downloads. Close the document when idle.

**Remote code**

All executable code is packaged in the extension. Downloaded images are treated as data.

**Data handling**

Image bytes, user-entered notes, sanitized filenames, folder permissions and preferences are processed locally. The tray retains staged images until saved or removed. Selected image resources may be requested again from the original host. No advertising, analytics or developer-operated collection service is used.

## Certification notes

No login, purchases or test account are required. Load the extension and refresh the test page. The practice image in the welcome window does not write files.

1. Open https://shiftw041.github.io/PicDrop/#prefs and scroll to the preferences screenshot. It is a normal image on a public page.
2. Drag the screenshot about 40 pixels and release promptly. Verify the saved PNG in Downloads/picdrop.
3. In the extension popup, open Preferences and enable folders and notes. Right-click the same image, choose a folder, enter a note and press Enter.
4. Right-click the image again, select Hold, then open the toolbar popup and choose Save all. Press Shift while right-clicking to restore the native menu.

## Greasy Fork

轻拖图片后松手，保存到本地。继续按住可选分类，也可以右键收图。支持在当前页面暂存多张图片、自动命名和写入图片备注。

安装后刷新网页，从 Tampermonkey 菜单打开「图兜 · 偏好设置与暂存」。请使用支持 Blob 下载的 Tampermonkey 5.4.6226 或更高版本。浏览器 API 模式可使用下载子目录，其他模式用分类名前缀区分文件。暂存图片只保留在当前页面，刷新或离开前请先保存。

脚本仅在用户主动保存或暂存时读取选中的图片。图片资源可能来自不同域名，脚本会匿名请求原图片地址。文件和备注均在本地处理。分享原文件时也会分享嵌入的备注。

## 关键词

浏览器存图、拖拽存图、网页图片保存、图片中转站、快速存图、图片分类、图片备注、PicDrop、图兜
