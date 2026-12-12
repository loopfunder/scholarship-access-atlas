import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));

test('the README example passes the local CLI only for its own sponsor slot', t => {
  const guide = readFileSync(join(repo, 'README.md'), 'utf8');
  const sample = guide.match(/^```json\n([\s\S]+?\n)```$/m)?.[1];
  assert.ok(sample, 'Include a complete JSON example with a final newline');
  const root = mkdtempSync(join(tmpdir(), 'scholarship-atlas-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of ['desk/project.json', 'sponsors.json', 'tools/desk-check']) {
    cpSync(join(repo, file), join(root, file), { recursive: true });
  }
  function check(id) {
    const slot = 'data/' + id + '/data.json';
    mkdirSync(join(root, 'data', id), { recursive: true });
    writeFileSync(join(root, slot), sample);
    const result = spawnSync(process.execPath, ['tools/desk-check/local.mjs', slot], {
      cwd: root, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(result.error);
    return result;
  }
  const good = check('s001');
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /ACCEPTED: s001/);
  const wrong = check('s002');
  assert.equal(wrong.status, 1, wrong.stdout + wrong.stderr);
  assert.match(wrong.stdout, /REJECTED: .*assigned slot/);
});
