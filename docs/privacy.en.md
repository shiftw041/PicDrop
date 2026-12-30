# PicDrop privacy and permissions

[Home](../README.en.md) · [简体中文](privacy.md) · [Support](https://github.com/shiftw041/PicDrop/issues)

PicDrop processes images on your device. It has no analytics or developer-operated image server. It does not send your images, notes or browsing history to the developer. Saving or staging a picture may request the selected file again from its original host without account credentials. The image host can observe this request.

## Extension

- Website access on HTTP and HTTPS lets PicDrop respond to gestures, display the folder picker and read the selected image. Restricting host access can limit saving, especially with separate image hosts.
- `storage` stores your preferences and folders. IndexedDB holds authorized directory handles, file counters, staged images and sanitized names. The tray does not retain source URLs. Saving or removing a staged image removes it from the tray.
- `downloads` saves files via the browser, which can keep download history. Writing to a separately authorized folder requires permission and creates no browser download entry.
- `offscreen` handles image format checks, note embedding and file operations. No remote code is loaded.

## Userscript

Tampermonkey stores preferences and counters. Staged images stay in memory for the current page only. The script uses `@connect *` because image hosts vary by page. It requests the selected image with anonymous `GM_xmlhttpRequest` and saves it through `GM_download`.

## Files and deletion

Notes are embedded in supported images and may be visible to anyone who receives the file. Remove staged items in the tray. Uninstalling the extension clears its local settings and tray. Files already saved to disk stay under your control. Contact the developer via [GitHub Issues](https://github.com/shiftw041/PicDrop/issues) without attaching private files.
