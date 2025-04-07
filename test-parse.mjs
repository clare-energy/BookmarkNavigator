import * as cheerio from 'cheerio';
import * as fs from 'fs';

// Read the bookmarks file
const content = fs.readFileSync('./bookmarks.html', 'utf-8');
const $ = cheerio.load(content);

// Print total number of <a> tags
console.log('Total <a> tags:', $('a').length);

// Check for case sensitivity - different ways of writing TAGS
let tagsFound = false;
$('a').each((i, element) => {
  for (const attr of element.attributes) {
    if (attr.name.toUpperCase() === 'TAGS') {
      console.log('\nFound a tagged bookmark:');
      console.log('Attribute name (exact case):', attr.name);
      console.log('Title:', $(element).text().trim());
      console.log('URL:', $(element).attr('href'));
      console.log('Tags:', attr.value);
      tagsFound = true;
      if (tagsFound) break;
    }
  }
  if (tagsFound && i > 10) return false; // Stop after finding a few
});

if (!tagsFound) {
  console.log('No tagged bookmarks found');
}
