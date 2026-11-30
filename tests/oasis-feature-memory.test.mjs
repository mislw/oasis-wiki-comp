import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';


const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillRoot = path.join(root, 'skills', 'oasis-wiki');
const rememberScript = path.join(skillRoot, 'scripts', 'remember-oasis-feature.ps1');


function filesBelow(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...filesBelow(absolute));
    else files.push(absolute);
  }
  return files;
}


test('feature memory distills task context and records conversation source evidence', (t) => {
  const tempRoot = mkdtempSync(path.join(os.tmpdir(), 'oasis-feature-memory-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));

  const projectRoot = path.join(tempRoot, 'DemoProject');
  const codexHome = path.join(tempRoot, 'codex-home');
  const attachmentPath = path.join(tempRoot, 'combat-design.md');
  mkdirSync(projectRoot, { recursive: true });
  mkdirSync(codexHome, { recursive: true });
  writeFileSync(path.join(projectRoot, 'Feature.lua'), 'return { enabled = true }\n');
  writeFileSync(attachmentPath, '# Combat Design\nThe server owns reward settlement.\n');

  execFileSync('git', ['init'], { cwd: projectRoot, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Memory Test'], { cwd: projectRoot });
  execFileSync('git', ['config', 'user.email', 'memory@example.test'], { cwd: projectRoot });
  execFileSync('git', ['add', '.'], { cwd: projectRoot });
  execFileSync('git', ['-c', 'commit.gpgsign=false', 'commit', '-m', 'Initial feature'], {
    cwd: projectRoot,
    stdio: 'ignore',
  });

  const result = spawnSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    rememberScript,
    '-ProjectRoot',
    projectRoot,
    '-Title',
    'Reward settlement memory',
    '-Summary',
    'Remember the completed reward settlement feature.',
    '-Requirements',
    'Rewards must be settled by the server.',
    '-Decisions',
    'Reuse the existing settlement RPC.',
    '-Implementation',
    'Feature.lua owns the settlement switch.',
    '-Pitfalls',
    'Client-side settlement caused duplicate rewards.',
    '-Verification',
    'Passed reconnect and duplicate-click checks.',
    '-SourceFiles',
    attachmentPath,
    '-SourceNotes',
    'combat-design.md: server owns reward settlement.',
    '-Keywords',
    'reward,settlement,reconnect',
  ], {
    encoding: 'utf8',
    env: { ...process.env, CODEX_HOME: codexHome },
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  const generatedFiles = filesBelow(path.join(codexHome, 'oasis-project-cache'));
  const memoryPath = generatedFiles.find((file) => file.endsWith('.md') && file.includes(`${path.sep}features${path.sep}`));
  assert.ok(memoryPath, 'feature memory Markdown should be generated');

  const memory = readFileSync(memoryPath, 'utf8');
  assert.match(memory, /## Requirements\r?\nRewards must be settled by the server\./);
  assert.match(memory, /## Confirmed Decisions\r?\nReuse the existing settlement RPC\./);
  assert.match(memory, /## Implementation Notes\r?\nFeature\.lua owns the settlement switch\./);
  assert.match(memory, /## Pitfalls And Errors\r?\nClient-side settlement caused duplicate rewards\./);
  assert.match(memory, /## Verification\r?\nPassed reconnect and duplicate-click checks\./);
  assert.match(memory, /## Conversation Sources/);
  assert.match(memory, /combat-design\.md/);
  assert.match(memory, /server owns reward settlement/);
  assert.match(memory, /SHA-256:/);
  assert.match(memory, /reward, settlement, reconnect/);

  const indexPath = generatedFiles.find((file) => file.endsWith('features.tsv'));
  assert.ok(indexPath, 'feature-memory index should be generated');
  assert.match(readFileSync(indexPath, 'utf8'), /reward, settlement, reconnect/);
});


test('Skill automatically records verified feature work unless the user opts out', () => {
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  const projectCache = readFileSync(path.join(skillRoot, 'references', 'project-cache.md'), 'utf8');
  const portableInstructions = readFileSync(path.join(skillRoot, 'AGENTS.md'), 'utf8');

  for (const contents of [skill, projectCache, portableInstructions]) {
    assert.match(contents, /完成并验证|completed and verified/iu);
    assert.match(contents, /不要记录|do not record|opt(?:s)? out/iu);
    assert.match(contents, /remember-oasis-feature\.ps1/);
  }
});
