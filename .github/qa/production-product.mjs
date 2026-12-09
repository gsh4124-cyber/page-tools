import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { affectsDeployment, changedFiles, isAncestor, isSha, origins, products } from './production-plan.mjs';

const head = process.env.GITHUB_SHA;
const evidence = join(process.env.RUNNER_TEMP, `page-tools-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}`);
const allSteps = JSON.parse(process.env.PRODUCTION_PLAN);
const receipt = product => join(evidence, `${product}.json`);

function run(command, args, env) {
  execFileSync(command, args, { stdio: 'inherit', env });
}
const node = (script, args, env) => run(process.execPath, [script, ...args], env);

async function readRevision(product) {
  const url = `${origins[product]}/build-revision.txt?verify=${head}-${Date.now()}`;
  const response = await fetch(url, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`${product}: revision marker returned HTTP ${response.status}`);
  const revision = (await response.text()).trim();
  if (!isSha(revision)) throw new Error(`${product}: invalid deployed revision marker`);
  return revision;
}

async function resolveRevision(product, requireHead) {
  if (requireHead) return head; // verify-production waits for the exact push revision.
  // Cloudflare can keep a product at an older repository commit when another product
  // is deployed. Only accept it if its production inputs are identical to this run's.
  const deadline = Date.now() + 10 * 60_000;
  do {
    try {
      const revision = await readRevision(product);
      if (isAncestor(revision, head) && !changedFiles(revision, head).some(file => affectsDeployment(product, file))) return revision;
      console.log(`Waiting for ${product}: ${revision} does not match the production inputs at ${head}`);
    } catch (error) {
      console.log(`Waiting for ${product}: ${error.message}`);
    }
    if (Date.now() < deadline) await wait(10000);
  } while (Date.now() < deadline);
  throw new Error(`${product}: could not match the served deployment to this run`);
}

async function verifyAndTest(product) {
  const { requireHead } = allSteps[product];
  const revision = await resolveRevision(product, requireHead);
  const env = {
    ...process.env,
    GITHUB_SHA: revision,
    PROJECTS: product,
    QA_PRODUCT: product,
    SEARCH_ENTRY_EVIDENCE: `qa_evidence/search-entry/${product}`,
    // The retry loop above already resolved recovered releases. Fail if production
    // moved while building the reference files, so a later run can retry the product.
    ...(!requireHead && { DEPLOY_WAIT_ATTEMPTS: '1' }),
  };
  if (product === 'pc-checkup') run('python3', ['pc-checkup/tools/build_site.py'], env);
  else run('python3', ['tools/build_static.py', product], env);
  node('tools/verify-production.mjs', [], env);
  env.GITHUB_SHA = head; // Browser evidence identifies the checked-out test suite separately.
  node('.github/qa/open.mjs', ['--check', `${origins[product]}/`], env);

  if (product === 'random-ppobgi') {
    env.DEPLOY_VERIFIED_SHA = revision;
    env.SETTINGS_TEST_EVIDENCE = 'random-ppobgi/qa_evidence/live/settings';
    env.GAME_CONTRACT_EVIDENCE = 'random-ppobgi/qa_evidence/live/game-contract';
    env.GUIDE_TEST_EVIDENCE = 'random-ppobgi/qa_evidence/live/guides';
    for (const test of ['live-browser-proof', 'experience-browser-smoke', 'settings-browser-smoke', 'game-contract-browser', 'guide-browser-smoke']) {
      node(`random-ppobgi/tests/${test}.mjs`, [], env);
    }
  } else if (product === 'bible-reader') {
    node('bible-reader/tools/production-smoke.mjs', [], env);
  } else {
    node('pc-checkup/tools/device-experience-smoke.mjs', [], env);
  }

  for (const test of ['site-flow-smoke', 'full-site-audit', 'search-entry-smoke']) node(`tools/${test}.mjs`, [], env);
  if (product !== 'random-ppobgi') node('tools/continuity-smoke.mjs', [], env);

  if (await readRevision(product) !== revision) throw new Error(`${product}: deployment changed during browser QA`);
  mkdirSync(evidence, { recursive: true });
  writeFileSync(receipt(product), JSON.stringify({ revision }));
  console.log(`${product}: production files and browser QA passed for ${revision}`);
}

function notifyVerified() {
  const failures = [];
  for (const product of products.filter(product => allSteps[product].notify && existsSync(receipt(product)))) {
    const { revision } = JSON.parse(readFileSync(receipt(product), 'utf8'));
    const env = { ...process.env, GITHUB_SHA: revision, PROJECTS: product };
    try { node('tools/notify-indexnow.mjs', [], env); }
    catch (error) { failures.push(error); }
    finally {
      const report = 'qa_evidence/search-discovery/indexnow.json';
      if (existsSync(report)) renameSync(report, `qa_evidence/search-discovery/${product}.json`);
    }
  }
  if (failures.length) throw new AggregateError(failures, 'IndexNow notification failed');
}

const action = process.argv[2];
if (!isSha(head)) throw new Error('Full GITHUB_SHA required');
if (action === 'notify') notifyVerified();
else if (products.includes(action) && allSteps[action]?.run) await verifyAndTest(action);
else throw new Error(`Unplanned production QA target: ${action}`);
