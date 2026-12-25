// Android uses the existing OpenStreetMap data with the Android tile/marker
// renderer. Keep react-native-maps linked on iOS, but exclude its unused Android
// SDK (and WorkManager/Room startup provider) from the Android native package.
module.exports = {
  dependencies: {
    'react-native-maps': { platforms: { android: null } },
  },
};
