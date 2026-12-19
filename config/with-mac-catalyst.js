const { IOSConfig, withPodfile, withPodfileProperties, withXcodeProject, withEntitlementsPlist, withInfoPlist } = require('expo/config-plugins');

const macSettings = {
  SUPPORTS_MACCATALYST: 'YES',
  SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD: 'NO',
  DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER: 'NO',
};

function enablePodSupport(source) {
  const entries = [...source.matchAll(/^([ \t]*:mac_catalyst_enabled[ \t]*=>[ \t]*)(false|true)(,.*)$/gm)];
  if (entries.length !== 1) throw new Error('Expected exactly one React Native Catalyst switch in the generated Podfile.');
  return source.replace(entries[0][0], `${entries[0][1]}true${entries[0][3]}`);
}

function withMacCatalyst(config) {
  // The Catalyst workspace is generated separately; the ordinary iOS prebuild never loads these mods.
  config = withXcodeProject(config, mod => {
    const project = mod.modResults;
    const { target } = IOSConfig.XcodeUtils.getApplicationNativeTarget({ project, projectName: mod.modRequest.projectName });
    for (const [, { buildSettings }] of IOSConfig.XcodeUtils.getBuildConfigurationsForListId(project, target.buildConfigurationList)) {
      Object.assign(buildSettings, macSettings);
    }
    return mod;
  });
  config = withPodfile(config, mod => {
    mod.modResults.contents = enablePodSupport(mod.modResults.contents);
    return mod;
  });
  config = withPodfileProperties(config, mod => {
    // The precompiled mobile libraries need not provide Mac Catalyst slices.
    mod.modResults['ios.buildReactNativeFromSource'] = 'true';
    mod.modResults.EXPO_USE_PRECOMPILED_MODULES = 'false';
    return mod;
  });
  config = withEntitlementsPlist(config, mod => {
    Object.assign(mod.modResults, {
      'com.apple.security.app-sandbox': true,
      'com.apple.security.network.client': true,
      'com.apple.security.device.audio-input': true,
      'com.apple.security.device.camera': true,
      'com.apple.security.personal-information.location': true,
      'com.apple.security.files.user-selected.read-only': true,
    });
    return mod;
  });
  return withInfoPlist(config, mod => {
    mod.modResults.LSApplicationCategoryType = 'public.app-category.social-networking';
    mod.modResults.NSAppTransportSecurity = { NSAllowsArbitraryLoads: false };
    return mod;
  });
}

module.exports = withMacCatalyst;
module.exports.enablePodSupport = enablePodSupport;
