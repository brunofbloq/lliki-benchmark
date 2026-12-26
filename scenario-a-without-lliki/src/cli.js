'use strict';

// Command-line entry (architecture §4.1).
//
//   ./build.sh --wiki <dir> --out <dir> [--config <file.json>]
//
// Exit codes: 0 success (warnings allowed), 1 build error, 2 usage error.

const fs = require('fs');
const path = require('path');

const config = require('./config');
const discover = require('./discover');
const render = require('./render');
const page = require('./page');
const output = require('./output');

const USAGE = `Usage: build.sh --wiki <dir> --out <dir> [--config <file.json>]

Generates a single-page static wiki from the Markdown files in <dir> into <out>.
<dir> is read-only and never written to.

Options:
  --wiki <dir>     wiki directory to read (required)
  --out <dir>      output directory to write (created if missing, required)
  --config <file>  JSON config file (optional)
  -h, --help       show this help
`;

function parseArgs(argv) {
  const args = { wiki: null, out: null, config: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if ((['--wiki', '--out', '--config'].includes(a) &&
        (!argv[i + 1] || argv[i + 1].startsWith('--'))) || /^--(wiki|out|config)=$/.test(a)) {
      return { error: `missing value for ${a}` };
    }
    if (a === '--wiki') { args.wiki = argv[++i]; }
    else if (a === '--out') { args.out = argv[++i]; }
    else if (a === '--config') { args.config = argv[++i]; }
    else if (a === '-h' || a === '--help') { args.help = true; }
    else if (a.startsWith('--wiki=')) { args.wiki = a.slice(7); }
    else if (a.startsWith('--out=')) { args.out = a.slice(6); }
    else if (a.startsWith('--config=')) { args.config = a.slice(9); }
    else { return { error: `unknown argument: ${a}` }; }
  }
  return args;
}

function readClientFile(name) {
  return fs.readFileSync(path.join(__dirname, 'client', name), 'utf8');
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.help) { process.stdout.write(USAGE); return 0; }
  if (args.error) {
    process.stderr.write(`build: ${args.error}\n\n${USAGE}`);
    return 2;
  }
  if (!args.wiki || !args.out) {
    process.stderr.write(`build: --wiki and --out are required\n\n${USAGE}`);
    return 2;
  }

  let cfg;
  try {
    cfg = config.load(args.config ? path.resolve(args.config) : null);
  } catch (err) {
    process.stderr.write(`build: ${err.message}\n`);
    return 1;
  }

  const wikiAbs = path.resolve(args.wiki);
  const outAbs = path.resolve(args.out);
  const repoAbs = path.resolve(__dirname, '..');

  let docs;
  try {
    docs = discover.discover(wikiAbs, cfg);
  } catch (err) {
    process.stderr.write(`build: ${err.message}\n`);
    return 1;
  }

  const excludedFn = discover.makeExclusion(cfg);

  let site;
  try {
    site = render.buildSite(docs, { absWiki: wikiAbs, excluded: excludedFn });
  } catch (err) {
    process.stderr.write(`build: ${err.message}\n`);
    return 1;
  }

  const title = page.resolveTitle({
    configTitle: cfg.title,
    documents: site.documents,
    wikiDirName: path.basename(wikiAbs),
  });

  const indexHtml = page.buildPage({ title, documents: site.documents });
  const files = new Map([
    ['index.html', indexHtml],
    ['app.css', readClientFile('app.css')],
    ['app.js', readClientFile('app.js')],
    ['search.js', readClientFile('search.js')],
  ]);

  try {
    output.writeSite(outAbs, { wikiAbs, repoAbs }, { files, assets: site.assets.keys() });
  } catch (err) {
    process.stderr.write(`build: ${err.message}\n`);
    return 1;
  }

  // Warning summary (names the source file and the target, never excluded
  // content).
  if (site.warnings.length) {
    process.stderr.write(`build: ${site.warnings.length} warning(s)\n`);
    for (const w of site.warnings) {
      process.stderr.write(`  ${w.file}: ${w.message}\n`);
    }
  }
  process.stdout.write(
    `build: wrote ${outAbs}\n` +
    `  documents: ${site.documents.length}, sections: ` +
    `${site.documents.reduce((n, d) => n + d.sections.length, 0)}, ` +
    `assets: ${site.assets.size}\n`);
  return 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = { main, parseArgs };
