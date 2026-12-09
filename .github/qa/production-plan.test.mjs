import assert from 'node:assert/strict';
import test from 'node:test';
import { planProducts, products, recordCheckpoints } from './production-plan.mjs';

const head = 'a'.repeat(40);
const previous = 'b'.repeat(40);
const earlier = 'c'.repeat(40);
const baselines = Object.fromEntries(products.map(product => [product, previous]));
const selected = plan => products.filter(product => plan[product].run);
const noChanges = () => [];

test('a single-product push only targets that product and requires its pushed SHA', () => {
  const plan = planProducts({ head, pushFiles: ['random-ppobgi/i18n-v2.js'], checkpoints: baselines, history: noChanges });
  assert.deepEqual(selected(plan), ['random-ppobgi']);
  assert.equal(plan['random-ppobgi'].requireHead, true);
});

test('shared browser and build paths target all three, with a new deployment required for build inputs', () => {
  for (const file of ['.github/qa/browser.mjs', '.github/workflows/product-health-monitor.yml', 'tools/full-site-audit.mjs', 'tools/share_metadata.py']) {
    const plan = planProducts({ head, pushFiles: [file], checkpoints: baselines, history: noChanges });
    assert.deepEqual(selected(plan), products);
    assert.equal(products.every(product => plan[product].requireHead), file.endsWith('.py'));
  }
});

test('cancelled jobs carry forward only the products lacking a successful step', () => {
  const checkpoints = {};
  const name = 'Production Browser QA (live deployed sites)';
  recordCheckpoints(checkpoints, [{ name, conclusion: 'cancelled', steps: [
    { name: 'Verify and test bible-reader', conclusion: 'success' },
    { name: 'Verify and test pc-checkup', conclusion: 'cancelled' },
  ] }], previous);
  recordCheckpoints(checkpoints, [{ name, conclusion: 'success', steps: products.map(product => ({
    name: `Verify and test ${product}`, conclusion: 'success',
  })) }], earlier);
  const plan = planProducts({ head, pushFiles: ['random-ppobgi/i18n-v2.js'], checkpoints,
    history: baseline => baseline === earlier ? ['pc-checkup/app.js'] : [],
  });
  assert.deepEqual(selected(plan), ['random-ppobgi', 'pc-checkup']);
  assert.equal(plan['pc-checkup'].requireHead, false);
  assert.equal(plan['pc-checkup'].notify, true);
  assert.equal(checkpoints['bible-reader'], previous);
});

test('missing checkpoint evidence is conservative and a test-only edit needs no new deployment', () => {
  assert.deepEqual(selected(planProducts({ head, pushFiles: [], checkpoints: {}, history: noChanges })), products);
  const plan = planProducts({ head, pushFiles: ['random-ppobgi/tests/live-browser-proof.mjs'], checkpoints: baselines, history: noChanges });
  assert.deepEqual(selected(plan), ['random-ppobgi']);
  assert.equal(plan['random-ppobgi'].requireHead, false);
  assert.equal(plan['random-ppobgi'].notify, false);
});
