# Bookmark Tag Explorer for Firefox

This extension allows you to visualize and explore your Firefox bookmarks through tag-based filtering and visualizations.

## Features

- Interactive tag cloud showing the most frequently used tags in your bookmarks
- Filter bookmarks by clicking on tags in the tag cloud
- Additional filtering options by year and text search
- Responsive sidebar interface for easy bookmark navigation
- Statistics on your bookmark collection
- Real-time updates when bookmarks are added, edited, or removed

## Installation

### Temporary Installation (For Testing)

1. Open Firefox
2. Type `about:debugging` in the address bar
3. Click on "This Firefox" in the left sidebar
4. Click "Load Temporary Add-on..."
5. Navigate to the `firefox-extension` folder and select the `manifest.json` file
6. The extension will be installed and remain active until Firefox is closed

### Permanent Installation (Developer Edition or Nightly)

1. Create a zip file of the extension contents
2. Rename the zip file to have a `.xpi` extension
3. Go to `about:config` in Firefox and set `xpinstall.signatures.required` to `false`
4. Open Firefox and drag-and-drop the .xpi file into the browser
5. Follow the installation prompts

Note: Unsigned extensions can only be permanently installed in Firefox Developer Edition or Firefox Nightly.

## Using the Extension

1. Click the extension icon in the toolbar to see basic bookmark statistics
2. Click "Open in Sidebar" to open the full tag explorer interface
3. In the sidebar:
   - Search for bookmarks using the search box
   - Filter tags using the tag search box
   - Filter by year using the dropdown
   - Click on tags in the tag cloud to filter bookmarks
   - Click on bookmark tags to add them as filters
   - Use the filter chips at the top to see active filters

## Tag Detection

This extension looks for tags in your bookmarks in several ways:

1. Native Firefox tags (if available)
2. Tags in square or round brackets at the end of titles: "Bookmark Title [tag1, tag2]"
3. Hashtags in titles: "Bookmark Title #tag1 #tag2"
4. Tags prefixed format: "Bookmark Title | Tags: tag1, tag2"
5. Tags in URL fragments: "https://example.com/#tags=tag1,tag2"

## Troubleshooting

If you don't see the expected tags:

1. Try refreshing the bookmarks by clicking "Refresh" in the popup
2. Make sure your bookmarks use one of the supported tag formats
3. If you've just added tags to bookmarks, they might take a moment to be detected

## Privacy

This extension processes your bookmarks locally within your browser. No data is sent to external servers or shared with third parties.

## Known Limitations

- Currently, the extension processes tags based on title patterns since Firefox's native tagging system is not fully accessible via the WebExtension API
- Very large bookmark collections might take a moment to process on startup

## License

MIT License