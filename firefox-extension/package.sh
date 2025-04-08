#!/bin/bash

# Simple script to package the Firefox extension into an .xpi file

# Define variables
EXTENSION_NAME="bookmark-tag-explorer"
VERSION=$(grep '"version"' manifest.json | cut -d'"' -f4)
OUTPUT_FILE="../${EXTENSION_NAME}-${VERSION}.xpi"

# Print initial message
echo "Packaging Bookmark Tag Explorer extension..."
echo "Version: $VERSION"

# Create temporary directory for packaging
TEMP_DIR=$(mktemp -d)
echo "Creating temporary directory: $TEMP_DIR"

# Copy all extension files to temporary directory
cp -r * "$TEMP_DIR/"
echo "Copied extension files to temporary directory"

# Remove any existing package files and temporary files
rm -f "$OUTPUT_FILE"
find "$TEMP_DIR" -name "*.sh" -delete
find "$TEMP_DIR" -name "*.zip" -delete
find "$TEMP_DIR" -name "*.xpi" -delete
find "$TEMP_DIR" -name ".git*" -delete
echo "Removed unnecessary files"

# Create the zip file (which will be renamed to .xpi)
cd "$TEMP_DIR"
zip -r "$OUTPUT_FILE" * -x "*.DS_Store" -x "package.sh" -x "*.git*" -x "*.zip" -x "*.xpi"
echo "Created zip file"

# Cleanup
cd -
rm -rf "$TEMP_DIR"
echo "Cleaned up temporary directory"

# Final output
echo "Extension packaged as: $OUTPUT_FILE"
echo "Done!"