import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const origins = {
  'bible-reader': 'https://bible-reader-1iz.pages.dev',
  'random-ppobgi': 'https://random-ppobgi.pages.dev',
  'pc-checkup': 'https://pc-checkup.pages.dev',
};
export const products = Object.keys(origins);
export const isSha = value => /^[0-9a-f]{40}$/.test(value ?? '') && !/^0+$/.test(value);
export function includesProduct(product) {
  const target = process.env.QA_PRODUCT;
  if (target && !products.includes(target)) throw new Error(`Unknown QA_PRODUCT: ${target}`);
  return !target || target === product;
}
const workflow = 'product-health-monitor.yml';
const jobName = 'Production Browser QA (live deployed sites)';
const buildTool = /^tools\/(build_static|release_metadata|asset_cache|share_metadata)\.py$/;
const qaOnly = {
  'bible-reader': /^bible-reader\/tools\/(production-smoke|reader-(detail|experience)-smoke|memory-(collection|draft|grading|practice|quiz|usability)-smoke|memory-(quiz-mobile|tablet-layout|detail-audit))\.mjs$/,
  'random-ppobgi': /^random-ppobgi\/tests\//,
  'pc-checkup': /^pc-checkup\/tools\/(device-experience|production|header-layout)-smoke\.mjs$/,
};

export function affectsBrowser(product, file) {
  return file.startsWith(`${product}/`) || file.startsWith('tools/') ||
    file.startsWith('.github/qa/') || file === `.github/workflows/${workflow}`;
}

export function affectsDeployment(product, file) {
  return buildTool.test(file) || (file.startsWith(`${product}/`) && !qaOnly[product].test(file));
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 ** 2, stdio: ['ignore', 'pipe', 'pipe'] });
export function isAncestor(base, head) {
  if (!isSha(base)) return false;
  try { git('merge-base', '--is-ancestor', base, head); return true; }
  catch (error) {
    if (error.status === 1 || error.status === 128) return false;
    throw error;
  }
}

export function changedFiles(base, head) {
  return git('diff', '--name-only', '--no-renames', '-z', base, head).split('\0').filter(Boolean);
}

function changedSince(base, head, product) {
  // First-parent merges record changes introduced to main, including a later revert.
  return git('log', '--first-parent', '--diff-merges=first-parent', '--name-only', '-z', '--format=',
    '--no-renames', `${base}..${head}`, '--', `${product}/`, 'tools/', '.github/qa/',
    `.github/workflows/${workflow}`).split('\0').map(path => path.replace(/^\n+/, '')).filter(Boolean);
}

function hasCheckpointsAt(revision) {
  try { git('cat-file', '-e', `${revision}:.github/qa/production-plan.mjs`); return true; }
  catch (error) {
    if (error.status === 128) return false;
    throw error;
  }
}

export function planProducts({ head, pushFiles, checkpoints, history = changedSince }) {
  return Object.fromEntries(products.map(product => {
    const baseline = checkpoints[product];
    const since = baseline ? history(baseline, head, product) : [];
    const requireHead = pushFiles?.some(file => affectsDeployment(product, file)) ?? false;
    const run = !baseline || pushFiles?.some(file => affectsBrowser(product, file)) || since.some(file => affectsBrowser(product, file));
    return [product, { run: Boolean(run), requireHead, notify: requireHead || since.some(file => affectsDeployment(product, file)), baseline }];
  }));
}

export function recordCheckpoints(checkpoints, jobs, head) {
  const job = jobs.find(job => job.name === jobName);
  for (const product of products) {
    if (!checkpoints[product] && job?.steps?.some(step => step.name === `Verify and test ${product}` && step.conclusion === 'success')) {
      checkpoints[product] = head;
    }
  }
}

async function getCheckpoints(head, env) {
  const checkpoints = {};
  async function get(path) {
    const response = await fetch(`${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/actions/${path}`, {
      headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Actions history returned HTTP ${response.status}`);
    return response.json();
  }
  try {
    // The job steps survive cancellation. Use the latest attempt's recorded successes,
    // including successes where another product failed or the overall run was cancelled.
    for (let page = 1; page <= 10; page++) {
      const { workflow_runs: runs } = await get(`workflows/${workflow}/runs?branch=main&status=completed&per_page=100&page=${page}`);
      for (const run of runs) {
        if (!['push', 'workflow_dispatch'].includes(run.event) || run.run_number >= Number(env.GITHUB_RUN_NUMBER) ||
            !isAncestor(run.head_sha, head)) continue;
        // Runs before the checkpoints were added cannot record one.
        if (!hasCheckpointsAt(run.head_sha)) return checkpoints;
        const { jobs } = await get(`runs/${run.id}/jobs?per_page=30`);
        recordCheckpoints(checkpoints, jobs, run.head_sha);
        if (products.every(product => checkpoints[product])) return checkpoints;
      }
      if (runs.length < 100) break;
    }
  } catch (error) {
    console.log(`::warning::Could not fully read production QA history (${error.message}); products without a checkpoint will be rechecked.`);
  }
  return checkpoints;
}

async function main(env) {
  const head = env.GITHUB_SHA;
  if (!isSha(head)) throw new Error('Full GITHUB_SHA required');
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
  const pushFiles = env.GITHUB_EVENT_NAME === 'push' && isAncestor(event.before, head) ? changedFiles(event.before, head) : null;
  const checkpoints = await getCheckpoints(head, env);
  // A missing push base is not enough evidence to skip any product.
  const plan = planProducts({ head, pushFiles, checkpoints: env.GITHUB_EVENT_NAME === 'push' && !pushFiles ? {} : checkpoints });
  const selected = products.filter(product => plan[product].run);
  console.log(`Live browser targets: ${selected.join(' ') || 'none'}`);
  console.log(JSON.stringify(plan, null, 2));
  appendFileSync(env.GITHUB_OUTPUT, `projects=${selected.join(' ')}\nplan=${JSON.stringify(plan)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.env);
