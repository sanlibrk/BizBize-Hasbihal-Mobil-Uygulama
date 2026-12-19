import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { enablePodSupport } = require('../config/with-mac-catalyst');

test('Catalyst Podfile mutation is scoped and idempotent', () => {
  const source = '      :mac_catalyst_enabled => false,\n      :ccache_enabled => false,\n';
  const result = '      :mac_catalyst_enabled => true,\n      :ccache_enabled => false,\n';
  assert.equal(enablePodSupport(source), result);
  assert.equal(enablePodSupport(result), result);
  assert.throws(() => enablePodSupport('new template without flag'));
  assert.throws(() => enablePodSupport(source.repeat(2)));
});

test('Ordinary iOS config never installs Catalyst mods', () => {
  const configure = require('../app.config');
  const before = process.env.BIZBIZE_BUILD_MAC_CATALYST;
  const config = require('../app.json').expo;
  try {
    delete process.env.BIZBIZE_BUILD_MAC_CATALYST;
    const mobile = configure({ config });
    assert.notEqual(mobile.ios?.entitlements?.['com.apple.security.app-sandbox'], true);
    process.env.BIZBIZE_BUILD_MAC_CATALYST = '1';
    const desktop = configure({ config });
    assert.equal(typeof desktop.mods.ios.xcodeproj, 'function');
    assert.equal(typeof desktop.mods.ios.podfile, 'function');
    assert.equal(mobile.mods.ios.xcodeproj, undefined);
    assert.equal(mobile.mods.ios.podfile, undefined);
    assert.equal(desktop.ios.bundleIdentifier, mobile.ios.bundleIdentifier);
  } finally {
    if (before === undefined) delete process.env.BIZBIZE_BUILD_MAC_CATALYST;
    else process.env.BIZBIZE_BUILD_MAC_CATALYST = before;
  }
});
