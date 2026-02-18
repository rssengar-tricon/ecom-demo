const fs = require('fs');
const path = require('path');

// Convert SVG to Base64 data URI
function svgToBase64(svgPath) {
  const svgContent = fs.readFileSync(svgPath, 'utf8');
  const base64 = Buffer.from(svgContent).toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

// Icons to convert
const projectRoot = path.join(__dirname, '..');
const iconsDir = path.join(projectRoot, 'src/features/email/infrastructure/templates/assets/icons');
const icons = {
  'invoice-confirmation': ['addons.svg', 'file.svg', 'tick.svg', 'pass.svg'],
  'social': ['facebook.svg', 'linkedin.svg', 'twitter.svg']
};

const output = {};

Object.keys(icons).forEach(category => {
  output[category] = {};
  icons[category].forEach(icon => {
    const iconPath = path.join(iconsDir, category, icon);
    if (fs.existsSync(iconPath)) {
      const iconName = icon.replace('.svg', '');
      output[category][iconName] = svgToBase64(iconPath);
      console.log(`✓ Converted ${category}/${icon}`);
    } else {
      console.log(`✗ Not found: ${iconPath}`);
    }
  });
});

// Write to JSON file
const outputPath = path.join(projectRoot, 'src/features/email/infrastructure/templates/assets/icons-base64.json');
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
console.log(`\n✓ Base64 icons saved to: ${outputPath}`);
