import { loadEnvFile } from 'node:process';
import { getCredentials } from '../lib/auth.js';
import { parseProblem, generateProblemText } from '../src/utils/parser.ts';

try {
  loadEnvFile();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const sample = `Title: Two Sum
Date: 2026-06-23
Difficulty: Easy
Tags: Array, HashMap
Platform: LeetCode
Favorite: true
Status: Mastered

Statement:
Given an array of integers.

Approach: Hash Map
Time Complexity: O(n)
Space Complexity: O(n)
Use a hash map.

Learning:
Legacy notes.

Mistakes:
Legacy mistakes.

Code:
function twoSum() {}
`;

let passed = 0;
let failed = 0;

function assert(name, condition) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.error(`  ✗ ${name}`);
  }
}

console.log('Parser tests');
const parsed = parseProblem('two-sum.txt', sample);
assert('parses title', parsed.title === 'Two Sum');
assert('parses tags', parsed.tags.includes('Array') && parsed.tags.includes('HashMap'));
assert('parses statement', parsed.statement?.includes('Given an array'));
assert('parses approaches', parsed.approaches.length === 1 && parsed.approaches[0].timeComplexity === 'O(n)');
assert('ignores legacy notes between approach and code', parsed.approaches[0].content === 'Use a hash map.');
assert('parses code', parsed.code?.includes('function twoSum'));
assert('parses favorite', parsed.favorite === true);
assert('stores raw', parsed.raw === sample);

const windowsSample = sample.replaceAll('\n', '\r\n');
const windowsProblem = parseProblem('two-sum.txt', windowsSample);
assert('parses Windows line endings', windowsProblem.title === parsed.title &&
  windowsProblem.tags.join(',') === parsed.tags.join(',') &&
  windowsProblem.approaches[0]?.timeComplexity === parsed.approaches[0]?.timeComplexity);
assert('preserves original Windows text', windowsProblem.raw === windowsSample);

const regenerated = generateProblemText(parsed);
const reparsed = parseProblem('two-sum.txt', regenerated);
assert('round-trip title', reparsed.title === parsed.title);
assert('round-trip approaches count', reparsed.approaches.length === parsed.approaches.length);
assert('omits removed sections and revision metadata on save', !/^(?:Learning|Mistakes|Status|Last Revised):/m.test(regenerated));

async function testApi(baseUrl) {
  console.log(`\nAPI tests (${baseUrl})`);
  const { username, password } = getCredentials();
  if (!username || !password) throw new Error('Set R_Username and R_Password before running API tests');

  const login = (credentials) => fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const rejectedLogin = await login({ username, password: `${password}!` });
  assert('rejects incorrect credentials', rejectedLogin.status === 401);
  const unauthenticatedList = await fetch(`${baseUrl}/api/problems`);
  assert('requires authentication for problems', unauthenticatedList.status === 401);

  const loginRes = await login({ username, password });
  if (!loginRes.ok) throw new Error(`Login returned HTTP ${loginRes.status}`);
  const { token } = await loginRes.json();
  assert('login returns token', typeof token === 'string' && !!token);
  const headers = { Authorization: `Bearer ${token}` };
  const session = await fetch(`${baseUrl}/api/auth/me`, { headers });
  assert('session verifies', session.ok && (await session.json()).username === username);

  const listRes = await fetch(`${baseUrl}/api/problems`, { headers });
  assert('GET /api/problems', listRes.ok);
  const problems = await listRes.json();
  assert('returns array', Array.isArray(problems));

  const testFile = `verify-test-${Date.now()}.txt`;
  const testContent = `Title: Verify Test\nDate: 2026-06-23\nDifficulty: Easy\nTags: Test\nFavorite: false\n\nStatement:\nTest.\n\nCode:\n`;
  const createRes = await fetch(`${baseUrl}/api/problems/${testFile}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: testContent }),
  });
  assert('POST create', createRes.ok);
  if (createRes.ok) {
    try {
      const listAfterCreate = await fetch(`${baseUrl}/api/problems`, { headers });
      const problemsAfterCreate = await listAfterCreate.json();
      assert('created file appears with expected content', problemsAfterCreate.some(
        p => p.filename === testFile && p.content === testContent
      ));
    } finally {
      const delRes = await fetch(`${baseUrl}/api/problems/${testFile}`, { method: 'DELETE', headers });
      assert('DELETE problem', delRes.ok);
    }
  }
  const badRes = await fetch(`${baseUrl}/api/problems/bad.json`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: 'x' }),
  });
  assert('POST rejects non-txt', badRes.status === 400);

  const spaRes = await fetch(`${baseUrl}/`);
  assert('serves frontend', spaRes.ok && (await spaRes.text()).includes('id="root"'));
}

try {
  await testApi(`http://localhost:${Number(process.env.PORT) || 3000}`);
} catch (e) {
  failed++;
  console.error('  ✗ API verification failed:', e.message);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
