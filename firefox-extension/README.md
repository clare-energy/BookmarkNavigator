# Bookmark Tag Explorer Firefox Extension

This Firefox extension provides a visual way to explore and filter your bookmarks by tags. It extracts tags from bookmark titles and displays them in an interactive tag cloud.

## Features

- **Tag Cloud Visualization**: View all tags in your bookmarks with font sizes proportional to usage frequency
- **Multiple Filtering Options**: Filter bookmarks by tags, search text, and creation year
- **Interactive Interface**: Click on tags to filter the bookmark display
- **Active Filters Display**: See and manage your active filters easily
- **Year-based Filtering**: View bookmarks created in specific years
- **Tag Search**: Filter the tag cloud itself to find specific tags
- **Real-time Tag Extraction**: Automatically extracts tags from bookmark titles

## Installation

### Temporary Installation (for development)

1. Open Firefox and navigate to `about:debugging`
2. Click "This Firefox"
3. Click "Load Temporary Add-on..."
4. Navigate to the extension folder and select the `manifest.json` file

### Permanent Installation

The extension is not yet available on the Firefox Add-ons store. Once published, you'll be able to install it directly from there.

## Usage

1. Click on the extension icon in the toolbar to see basic statistics about your bookmarks
2. Click "Open in Sidebar" to launch the full tag explorer interface
3. Click on tags in the tag cloud to filter your bookmarks
4. Use the search box to find specific bookmarks
5. Use the year selector to filter bookmarks by creation year
6. Use the tag search to filter the tag cloud itself

## Tag Format Support

The extension currently recognizes the following tag formats in bookmark titles:

1. Tags in brackets or parentheses: `Title [tag1, tag2]` or `Title (tag1, tag2)`
2. Hashtags: `Title #tag1 #tag2`

## Development

This extension is built with standard web technologies:

- HTML/CSS for layout and styling
- JavaScript for functionality
- Browser WebExtension APIs for bookmark access

To modify or contribute to this extension:

1. Clone this repository
2. Make your changes
3. Test the extension using the temporary installation method described above

## License

This project is licensed under the MIT License.

## Privacy

This extension accesses your browser bookmarks locally and does not transmit any data to external servers or services.
