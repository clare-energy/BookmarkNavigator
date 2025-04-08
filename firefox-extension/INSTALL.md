# Installing the Bookmark Tag Explorer Extension

This document explains different ways to install the Bookmark Tag Explorer Firefox extension.

## Option 1: Temporary Installation (Easiest)

This method works in any version of Firefox but the extension will only last until Firefox is closed.

1. Open Firefox
2. Type `about:debugging` in the address bar and press Enter
3. Click on "This Firefox" in the left sidebar
4. Click "Load Temporary Add-on..."
5. Navigate to the folder containing the extension files and select the `manifest.json` file
6. The extension will be installed immediately
7. You'll see the extension icon in your toolbar

Note: The extension will be automatically removed when you close Firefox.

## Option 2: Installation in Developer Edition or Nightly

For more permanent installation, you'll need Firefox Developer Edition or Firefox Nightly:

1. Download and install [Firefox Developer Edition](https://www.mozilla.org/en-US/firefox/developer/) or [Firefox Nightly](https://www.mozilla.org/en-US/firefox/channel/desktop/#nightly)
2. Open Firefox Developer Edition or Nightly
3. Type `about:config` in the address bar and press Enter
4. Accept the warning message
5. Search for `xpinstall.signatures.required`
6. Set it to `false` by double-clicking the value
7. Create a ZIP file of all the extension files
8. Rename the ZIP file to have a `.xpi` extension (e.g., `bookmark-tag-explorer.xpi`)
9. Drag and drop this XPI file into Firefox
10. Click "Add" when prompted

Now the extension will remain installed even after restarting Firefox.

## Option 3: Submit to Mozilla Add-ons (For Distribution)

To share with others who use regular Firefox:

1. Create an account on [Mozilla Add-ons](https://addons.mozilla.org/en-US/developers/)
2. Package the extension as a ZIP file
3. Submit the extension for review following Mozilla's guidelines
4. Once approved, anyone can install it from the Mozilla Add-ons website

## Troubleshooting Installation Issues

- **Extension doesn't appear after installation**: Check if it appears in `about:addons` - you might need to restart Firefox
- **"This extension could not be installed because it has not been verified"**: This means you need to use the Developer Edition/Nightly method or disable signature verification
- **Icons not appearing**: Make sure all icon files are present in the correct locations as specified in the manifest.json file