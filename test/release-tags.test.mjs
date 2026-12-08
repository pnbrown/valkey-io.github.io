// /download/releases/vX-Y-x/ must forward to the newest release of the line (issue #428).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newerFirst } from '../src/lib/release-tags.mjs';

const newest = (tags) => [...tags].sort(newerFirst)[0];

test('the highest patch wins, compared as numbers', () => {
  assert.equal(newest(['9.0.2', '9.0.10', '9.0.9']), '9.0.10');
});
test('a final release beats its own candidates', () => {
  assert.equal(newest(['9.2.0-rc1', '9.2.0', '9.2.0-rc2']), '9.2.0');
  assert.equal(newest(['9.2.0-rc2', '9.2.1']), '9.2.1');
});
test('a line with only candidates uses the newest candidate', () => {
  assert.equal(newest(['9.3.0-rc1', '9.3.0-rc2']), '9.3.0-rc2');
});
