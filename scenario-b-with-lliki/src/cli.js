'use strict';
// CLI: arguments, exit codes, orchestration.
// Pipeline: config -> discover -> parse all documents -> assign ids ->
// resolve links/assets -> render -> write.

const fs = require('fs');
const path = require('path');

const { loadConfig, defaultConfig } = require('./config');
const { discover } = require('./discover');
const { createParser, parseDocument } = require('./document');
const { createResolver } = require('./links');
const { installRules, renderDocument, renderPage, TEMPLATE_IDS } = require('./render');
const { assertDisjoint, prepareOutput, writeOutput } = require('./output');

const USAGE =
  'usage: build.sh --wiki <dir> --out <dir> [--config <file>]\n' +
  '  --wiki <dir>    directory of Markdown sources (read-only)\n' +
  '  --out <dir>     output directory (created if missing)\n' +
  '  --config <file> JSON configuration (title, include, exclude, order, useDefaultExcludes)\n';

function parseArgs(argv) {
  const args = { wiki: null, out: null, config: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const needValue = (name) => {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) {
        throw new Error(`missing value for ${name}`);
      }
      i += 1;
      return v;
    };
    if (a === '--wiki') args.wiki = needValue('--wiki');
    else if (a === '--out') args.out = needValue('--out');
    else if (a === '--config') args.config = needValue('--config');
    else if (a === '--help' || a === '-h') {
      return { help: true };
    } else {
      throw new Error(`unknown argument: ${a}`);
    }
  }
  if (!args.wiki) throw new Error('missing required argument --wiki');
  if (!args.out) throw new Error('missing required argument --out');
  return args;
}

/**
 * Run one build. Returns { docs, assets, warnings, outDir }.
 * Throws Error on any failure (bad config, unsafe output path, ...).
 */
function build({ wiki, out, config: configFile }) {
  const config = configFile ? loadConfig(configFile) : defaultConfig();

  const wikiStat = fs.existsSync(wiki) ? fs.statSync(wiki) : null;
  if (!wikiStat || !wikiStat.isDirectory()) {
    throw new Error(`wiki directory not found: ${wiki}`);
  }
  const wikiReal = fs.realpathSync(wiki);
  const outDir = path.resolve(out);
  assertDisjoint(outDir, wikiReal);

  // --- discover ---
  const found = discover(wikiReal, config);
  const warnings = [...found.warnings];

  // --- parse all documents and assign ids (pass 1) ---
  const md = createParser();
  installRules(md);
  const usedIds = new Set(TEMPLATE_IDS.map((id) => String(id)));
  const docs = [];
  const docsByRel = new Map();
  for (const file of found.docs) {
    const doc = parseDocument(file, md, usedIds);
    docs.push(doc);
    docsByRel.set(doc.rel, doc);
  }

  // --- resolve links and assets (pass 2) ---
  const resolver = createResolver({
    wikiRoot: wikiReal,
    files: found.files,
    dirs: found.dirs,
    docsByRel,
    config,
    warnings,
  });
  for (const doc of docs) resolver.applyTo(doc);

  // --- render (pass 3) ---
  const wikiName = config.title
    || (docs.length && docs[0].title)
    || path.basename(wikiReal);
  const docsHtml = docs.map((doc) => renderDocument(doc, md));
  const html = renderPage({ wikiName, docsHtml, docs });

  // --- write ---
  const files = [{ rel: 'index.html', data: html }];
  for (const [rel] of resolver.assets) {
    const abs = found.files.get(rel).abs;
    files.push({ rel: `files/${rel}`, data: fs.readFileSync(abs) });
  }
  prepareOutput(outDir, warnings);
  writeOutput(outDir, files);

  return { docs, assets: resolver.assets, warnings, outDir };
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(USAGE);
    return;
  }
  const result = build(args);
  for (const w of result.warnings) process.stderr.write(`warning: ${w}\n`);
  process.stdout.write(
    `built ${result.docs.length} documents, ${result.assets.size} assets -> ${result.outDir}\n`
  );
}

module.exports = { build, main, parseArgs, USAGE };

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`error: ${err.message}\n`);
    process.exitCode = 1;
  }
}
