# Installing the Bookmark Tag Explorer Extension

## Temporary Installation for Testing/Development

1. Open Firefox browser
2. Navigate to `about:debugging` in the address bar
3. Click on "This Firefox" tab in the left sidebar
4. Click "Load Temporary Add-on..."
5. Navigate to the extension folder and select the `manifest.json` file
6. The extension will be installed temporarily and will remain until Firefox is closed

## Creating a Package for Distribution

To create a package that can be submitted to Mozilla Add-ons:

1. Zip all the extension files (make sure manifest.json is in the root of the zip):
   ```
   zip -r bookmark-tag-explorer.zip . -x "*.git*" -x "*.DS_Store" -x "*.md"
   ```
2. The resulting `bookmark-tag-explorer.zip` can be submitted to the Mozilla Add-ons store

## Installation from Mozilla Add-ons (Future)

Once the extension is approved and published:

1. Visit the Mozilla Add-ons page for Bookmark Tag Explorer (link TBD)
2. Click "Add to Firefox"
3. Follow the on-screen prompts to complete installation

## Developer Mode Permanent Installation

For developers who want to install the extension permanently without using the Add-ons store:

1. Go to `about:config` in Firefox
2. Search for `xpinstall.signatures.required` and set it to `false`
3. Create an XPI file from your extension (same as zip file but with .xpi extension)
4. Drag and drop the XPI file into Firefox
5. Follow the installation prompts

Note: This method only works in Firefox Developer Edition or Firefox Nightly, not the regular release version.
