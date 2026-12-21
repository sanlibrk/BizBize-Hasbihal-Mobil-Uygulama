import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePodfile } from './prepare-podfile.mjs';

test('enables only the generated React Native Catalyst switch and is idempotent', () => {
  const source = "post_install do |installer|\n    :mac_catalyst_enabled => false,\n    :ccache_enabled => false\nend\n";
  const expected = source.replace('=> false,', '=> true,');
  assert.equal(preparePodfile(source), expected);
  assert.equal(preparePodfile(expected), expected);
});

test('fails closed with an unknown or ambiguous podfile', () => {
  assert.throws(() => preparePodfile('platform :ios, "16.4"\n'));
  assert.throws(() => preparePodfile(':mac_catalyst_enabled => false\n:mac_catalyst_enabled => false\n'));
});
