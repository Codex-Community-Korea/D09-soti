import { writeDataset } from './puzzle_factory.js';

const archive = [
  'https://www.gutenberg.org/cache/epub/27635/pg27635.txt',
  'https://www.gutenberg.org/cache/epub/16713/pg16713.txt',
];

// The optional reference check does not make the generated dataset depend on the network.
if (process.argv.includes('--check-archive')) {
  for (const url of archive) {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`Archive returned ${response.status}: ${url}`);
    const text = await response.text();
    if (!text.includes('PROJECT GUTENBERG')) throw new Error(`Unexpected archive text: ${url}`);
    console.log(`Archive checked: ${url}`);
  }
}

await writeDataset();
