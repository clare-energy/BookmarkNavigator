#!/bin/bash

# Script to package the Firefox extension for distribution

# Define extension name
EXTENSION_NAME="bookmark-tag-explorer"

# Create a temporary directory for packaging
mkdir -p temp_packaging

# Copy necessary files to the temporary directory
cp -r manifest.json icons popup sidebar background temp_packaging/

# Go to the temporary directory
cd temp_packaging

# Create the zip file
zip -r "../$EXTENSION_NAME.zip" .

# Go back to the original directory
cd ..

# Create an XPI file (for developer installation)
cp "$EXTENSION_NAME.zip" "$EXTENSION_NAME.xpi"

# Clean up
rm -rf temp_packaging

echo "Packaging completed!"
echo "Created: $EXTENSION_NAME.zip and $EXTENSION_NAME.xpi"
