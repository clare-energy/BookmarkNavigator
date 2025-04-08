// This is a utility script to generate PNG icons from SVG
// This can be used locally with Node.js, not in the actual extension

const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

// SVG icon data - a bookmark with a tag symbol
const svgIcon = `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z"/>
  <circle cx="18" cy="18" r="4" fill="none" stroke="#3B82F6" stroke-width="2"/>
  <path d="M21 15 L15 21" stroke="#3B82F6" stroke-width="2"/>
</svg>
`;

// Icon sizes to generate
const sizes = [16, 32, 48, 96];

// Function to create PNG from SVG
async function createPNGIcon(svgString, size) {
  // Create temporary SVG file
  const tempSvgPath = path.join(__dirname, 'temp-icon.svg');
  fs.writeFileSync(tempSvgPath, svgString);
  
  // Create canvas with specified size
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Load SVG and draw it to canvas
  const img = await loadImage(tempSvgPath);
  ctx.drawImage(img, 0, 0, size, size);
  
  // Convert canvas to PNG buffer
  const pngBuffer = canvas.toBuffer('image/png');
  
  // Save PNG file
  const pngPath = path.join(__dirname, 'icons', `icon-${size}.png`);
  fs.writeFileSync(pngPath, pngBuffer);
  
  // Remove temporary SVG file
  fs.unlinkSync(tempSvgPath);
  
  console.log(`Generated ${size}x${size} icon at ${pngPath}`);
}

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate all icon sizes
async function generateIcons() {
  for (const size of sizes) {
    await createPNGIcon(svgIcon, size);
  }
  console.log('All icons generated successfully!');
}

// Run the icon generation
generateIcons().catch(err => {
  console.error('Error generating icons:', err);
});