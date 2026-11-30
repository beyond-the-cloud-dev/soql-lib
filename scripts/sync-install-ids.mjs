#!/usr/bin/env node
// Puts the package version IDs from sfdx-project.json into the install pages.
// Runs before every docs build, so the site never shows an old install link
// and nobody has to edit the IDs by hand after a new package version.
//
//   node scripts/sync-install-ids.mjs          rewrite the docs
//   node scripts/sync-install-ids.mjs --check  only report, exit 1 when stale
//
// What it does in every file from DOCS that exists:
//   1. Any ID or "Name@x.y.z-n" alias of this repo's package is replaced with
//      the newest version listed in packageAliases.
//   2. The part between <!-- install-steps:start --> and
//      <!-- install-steps:end --> is regenerated: an install link for every
//      dependency from sfdx-project.json, then for the package itself.
// Versioned docs (website/versioned_docs/version-x.y.z) get the newest patch
// of their own x.y instead of the newest version overall.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCS = [
  'README.md',
  'website/installation.md',
  'website/introduction/installation.md',
  'website/docs/docs/installation.md'
];
const VERSIONED_DOCS = 'website/versioned_docs';
const VERSIONED_FILE = 'docs/installation.md';
const START = '<!-- install-steps:start -->';
const END = '<!-- install-steps:end -->';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const project = JSON.parse(
  readFileSync(join(root, 'sfdx-project.json'), 'utf8')
);
const aliases = project.packageAliases ?? {};
const packageDir = project.packageDirectories.find(dir => dir.package);
if (!packageDir) {
  fail('No package directory with a "package" name in sfdx-project.json.');
}

function fail(message) {
  console.error(`sync-install-ids: ${message}`);
  process.exit(1);
}

// All versions of a package from packageAliases, oldest first.
function versionsOf(name) {
  return Object.entries(aliases)
    .map(([alias, id]) => {
      const at = alias.lastIndexOf('@');
      const match = /^(\d+)\.(\d+)\.(\d+)-(\d+)$/.exec(alias.slice(at + 1));
      if (at < 0 || alias.slice(0, at) !== name || !match) return null;
      const parts = match.slice(1).map(Number);
      return { alias, id, parts, version: parts.slice(0, 3).join('.') };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const index = a.parts.findIndex((part, i) => part !== b.parts[i]);
      return index < 0 ? 0 : a.parts[index] - b.parts[index];
    });
}

function newest(versions, prefix = '') {
  return versions.filter(v => `${v.version}.`.startsWith(prefix)).at(-1);
}

// "SOQL Lib@6.12.0-1" or { package: "DML Lib", versionNumber: "4.0.0.LATEST" }
function resolveDependency(dependency) {
  if (dependency.package.includes('@')) {
    const name = dependency.package.slice(
      0,
      dependency.package.lastIndexOf('@')
    );
    const found = versionsOf(name).find(v => v.alias === dependency.package);
    if (found) return { name, ...found };
    fail(`No packageAliases entry for "${dependency.package}".`);
  }
  const version = (dependency.versionNumber ?? '')
    .split('.')
    .slice(0, 3)
    .join('.');
  const found = newest(versionsOf(dependency.package), `${version}.`);
  if (found) return { name: dependency.package, ...found };
  fail(
    `No packageAliases entry for "${dependency.package}@${version}-<build>". ` +
      `Copy it from the sfdx-project.json of ${dependency.package}.`
  );
}

function table(rows) {
  const widths = rows[0].map((_, column) =>
    Math.max(3, ...rows.map(row => row[column].length))
  );
  const line = cells =>
    `| ${cells.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`;
  return [
    line(rows[0]),
    line(widths.map(width => '-'.repeat(width))),
    ...rows.slice(1).map(line)
  ].join('\n');
}

function installSteps(own) {
  const steps = [
    ...(packageDir.dependencies ?? []).map(resolveDependency),
    { name: packageDir.package, ...own }
  ];
  const link = (host, id) =>
    `[Install](https://${host}.salesforce.com/packaging/installPackage.apexp?p0=${id})`;
  const rows = [
    ['Step', 'Package', 'Sandbox', 'Production'],
    ...steps.map((step, i) => [
      String(i + 1),
      `${step.name} ${step.version}`,
      link('test', step.id),
      link('login', step.id)
    ])
  ];
  const commands = steps.map(
    step =>
      `sf package install --package ${step.id} --target-org your-org-alias --wait 10`
  );
  return [
    table(rows),
    '',
    'Or with the Salesforce CLI:',
    '',
    '```bash',
    ...commands,
    '```'
  ].join('\n');
}

function sync(text, own, versions) {
  let result = text;
  for (const version of versions) {
    result = result.replaceAll(version.id, own.id);
    // 15-character form of the same ID
    result = result.replace(
      new RegExp(`${version.id.slice(0, 15)}(?![A-Za-z0-9])`, 'g'),
      own.id
    );
    result = result.replaceAll(version.alias, own.alias);
  }
  const start = result.indexOf(START);
  const end = result.indexOf(END);
  if (start >= 0 && end > start) {
    result =
      result.slice(0, start + START.length) +
      `\n\n${installSteps(own)}\n\n` +
      result.slice(end);
  }
  return result;
}

const versions = versionsOf(packageDir.package);
if (versions.length === 0) {
  fail(`No "${packageDir.package}@x.y.z-n" entry in packageAliases.`);
}

const targets = DOCS.map(file => ({ file, own: newest(versions) }));
if (existsSync(join(root, VERSIONED_DOCS))) {
  for (const dir of readdirSync(join(root, VERSIONED_DOCS))) {
    const match = /^version-(\d+\.\d+)\./.exec(dir);
    const own = match && newest(versions, `${match[1]}.`);
    if (own) {
      targets.push({ file: join(VERSIONED_DOCS, dir, VERSIONED_FILE), own });
    }
  }
}

const check = process.argv.includes('--check');
const stale = [];
for (const { file, own } of targets) {
  const path = join(root, file);
  if (!existsSync(path)) continue;
  const text = readFileSync(path, 'utf8');
  const synced = sync(text, own, versions);
  if (synced === text) continue;
  stale.push(file);
  if (!check) writeFileSync(path, synced);
}

if (check && stale.length > 0) {
  fail(
    `package IDs differ from sfdx-project.json in:\n  ${stale.join('\n  ')}\n` +
      'Run "node scripts/sync-install-ids.mjs" and commit the result.'
  );
}
const latest = newest(versions);
console.log(
  stale.length > 0
    ? `sync-install-ids: updated ${stale.join(', ')}`
    : `sync-install-ids: docs match ${latest.alias} (${latest.id})`
);
