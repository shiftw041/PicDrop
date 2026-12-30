# Install PicDrop

[Home](../README.en.md) · [Demos](https://shiftw041.github.io/PicDrop/#demo) · [Privacy](privacy.en.md)

Choose **one** installation method. Enabling both may trigger two downloads.

## Chrome or Edge extension

1. [Download and extract the ZIP](https://shiftw041.github.io/PicDrop/picdrop.zip) or use the [extension directory](../extension).
2. Open `chrome://extensions` or `edge://extensions`, enable Developer mode and select **Load unpacked**. Choose the folder containing `manifest.json`.
3. Try the practice image in the welcome window, then refresh any open tabs. To update, replace the files in the original folder and reload the extension.

Images go to `Downloads/picdrop` by default. Select the path in the toolbar popup to authorize another folder. The extension's tray holds up to 12 images or 64 MiB across tabs. Save any remaining images before uninstalling.

## Tampermonkey

Install [Tampermonkey](https://www.tampermonkey.net/) with [Blob download support](https://www.tampermonkey.net/documentation.php#api:GM_download) (5.4.6226 or later). Select **Install this script** on [Greasy Fork](https://greasyfork.org/en/scripts/613840) and refresh the page. Open **PicDrop · Preferences & tray** from the userscript menu.

The tray only lasts for the current page. Save it before refreshing or leaving. The script manager handles downloads. Browser API mode can use subfolders under Downloads. Other modes prefix the file name with the category. Only the extension supports choosing an arbitrary local folder.

## Using PicDrop

Drag at least 24 pixels and release quickly for the default folder. Hold for 350 ms after starting a drag to open the picker. Drop on a folder or the tray, or press Esc to cancel. Right-click an image to see the same options. Hold Shift to use the browser's original behavior.

Enable folders and notes in Preferences. Quick saves skip notes. When saving manually, press Enter to embed the note or Shift + Enter for a new line. If the file cannot be safely annotated, the original is saved with a warning. **Embedded notes travel with the image when shared.**
