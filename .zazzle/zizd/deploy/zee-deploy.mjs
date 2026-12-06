// Runs a deploy command with what zizd's `config` step resolved from zeeconfig and zeecrets (icelander.net
// docs/zeeconfig.md, "How a service uses it" and "zizd registration"):
//
//   node /zee-deploy.mjs <schema dir> -- wrangler deploy … [--dry-run]
//
// <schema dir> holds zeeconfig.schema.json and zeecrets.schema.json, which the build step copies from this pipeline's
// .zazzle/zizd/<pipeline>/zeeconfig/ and zeecrets/ folders into its artifacts.
//
// - Configuration: $ZAZZLE_INPUT/zeeconfig/vars.json (or, by hand only, the KEY=VALUE file ZEECONFIG_VARS_FILE names; the bucket, fetched, validated and rendered for the pipeline's
//   environment) becomes `--var NAME:VALUE` over the vars baked into the wrangler config. Only names in the zeeconfig
//   schema's `properties` are taken. No file, or an empty one: the baked vars are deployed unchanged (they are the
//   bootstrap, and a test checks them against the schema).
// - Secrets: $ZAZZLE_INPUT/secrets/.all.json (everything the step was given) is cut down to the names in the zeecrets
//   schema's `properties` (never the deploy's own Cloudflare credentials, which are not in it) and goes up with the
//   version as `--secrets-file` (additive: a secret set earlier stays). The values only pass through a mode-600 file
//   that is removed when the command ends; the log gets the names. Not with --dry-run.
//
// It never prints a value.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const dash = argv.indexOf('--');
if (dash !== 1 || argv.length < 3) {
  console.error('usage: node zee-deploy.mjs <schema dir> -- <command> [args…]');
  process.exit(2);
}
const [dir] = argv;
const [command, ...args] = argv.slice(2);
const input = process.env.ZAZZLE_INPUT || '/zazzle/input';
const nonEmpty = (f) => existsSync(f) && statSync(f).size > 0;
const names = (schema) => {
  const f = join(dir, schema);
  if (!existsSync(f)) throw new Error(`${f} is missing: the build step copies it into its artifacts`);
  return new Set(Object.keys(JSON.parse(readFileSync(f, 'utf8')).properties ?? {}));
};

const extra = [];
const varsFile = join(input, 'zeeconfig', 'vars.json');
const configNames = names('zeeconfig.schema.json');
// vars.json is what the builder writes; ZEECONFIG_VARS_FILE (KEY=VALUE lines) is only a fallback for a run by hand.
const linesFile = process.env.ZEECONFIG_VARS_FILE;
const rendered = nonEmpty(varsFile)
  ? JSON.parse(readFileSync(varsFile, 'utf8'))
  : linesFile && nonEmpty(linesFile)
    ? Object.fromEntries(readFileSync(linesFile, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
    : undefined;
if (rendered) {
  const vars = rendered;
  const taken = [];
  for (const [k, v] of Object.entries(vars)) {
    if (!configNames.has(k)) { console.log(`zeeconfig: ignoring ${k} (not in the schema)`); continue; }
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(k) || typeof v !== 'string') throw new Error(`zeeconfig vars.json: bad entry ${k}`);
    extra.push('--var', `${k}:${v}`);
    taken.push(k);
  }
  let lock = '';
  try { lock = readFileSync(join(input, 'zeeconfig', 'zeeconfig.lock.json'), 'utf8').replace(/\s+/g, '').slice(0, 300); } catch {}
  console.log(`zeeconfig: ${taken.length} rendered vars over the baked ones (${taken.sort().join(', ') || 'none'})${lock ? `; lock ${lock}` : ''}`);
} else {
  console.log('zeeconfig: no rendered vars; deploying the baked vars');
}

let tmp = '';
const secretNames = names('zeecrets.schema.json');
const allFile = join(input, 'secrets', '.all.json');
const dry = args.includes('--dry-run');
if (secretNames.size && nonEmpty(allFile)) {
  const all = JSON.parse(readFileSync(allFile, 'utf8'));
  const out = Object.fromEntries(Object.entries(all).filter(([k]) => secretNames.has(k)));
  const missing = [...secretNames].filter((k) => !(k in out));
  console.log(`zeecrets: ${Object.keys(out).sort().join(', ') || 'none'} go up with this version${dry ? ' (not in a dry run)' : ''}${missing.length ? `; not given: ${missing.join(', ')}` : ''}`);
  if (Object.keys(out).length && !dry) {
    tmp = mkdtempSync(join(tmpdir(), 'zeecrets-'));
    const file = join(tmp, 'secrets.json');
    writeFileSync(file, JSON.stringify(out), { mode: 0o600 });
    extra.push('--secrets-file', file);
  }
} else {
  console.log(secretNames.size ? 'zeecrets: no secrets given; the Worker keeps the secrets it has' : 'zeecrets: this Worker has no secrets');
}

const run = spawnSync(command, [...args, ...extra], { stdio: 'inherit' });
if (tmp) rmSync(tmp, { recursive: true, force: true });
if (run.error) throw run.error;
process.exit(run.status ?? 1);
