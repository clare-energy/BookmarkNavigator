const cheerio = require('cheerio');
const fs = require('fs');

// Read the bookmarks file
const content = fs.readFileSync('./bookmarks.html', 'utf-8');
const $ = cheerio.load(content);

// Find the first bookmark with tags
$('a').each((i, element) => {
  const tags = $(element).attr('TAGS');
  if (tags) {
    console.log('Found a tagged bookmark:');
    console.log('Title:', $(element).text());
    console.log('URL:', $(element).attr('HREF'));
    console.log('Tags:', tags);
    process.exit(0);
  }
});

console.log('No tagged bookmarks found');
