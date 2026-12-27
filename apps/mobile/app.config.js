// One codebase, two separate apps:
//   app   real accounts and data (src/app)
//   demo  scripted people on sample data (src/demo/app)
// Each build contains only its own routes, so demo data is not in the real app's bundle and
// the demo has no backend address. Without APP_MODE you get the real app.
const demo = process.env.APP_MODE === 'demo';
// The photo picker gets this too: given `false`, it removes the microphone permission calls need on Android.
const MIC = 'RoamR uses the microphone for calls you start or join.';

module.exports = {
  expo: {
    name: demo ? 'RoamR demo' : 'RoamR',
    slug: 'roamr',
    scheme: demo ? 'roamr-demo' : 'roamr',
    version: '0.2.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    backgroundColor: '#0F1923',
    ios: {
      supportsTablet: false,
      bundleIdentifier: demo ? 'app.roamr.demo' : 'app.roamr.mobile',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        // Keeps a joined call's audio running with the screen locked.
        ...(!demo && { UIBackgroundModes: ['audio'] }),
      },
      ...(process.env.EXPO_PUBLIC_APP_URL && !demo && { associatedDomains: [`applinks:${new URL(process.env.EXPO_PUBLIC_APP_URL).host}`] }),
    },
    android: {
      package: demo ? 'app.roamr.demo' : 'app.roamr.mobile',
      adaptiveIcon: { backgroundColor: '#1DBEFC', foregroundImage: './assets/android-icon-foreground.png' },
      ...(process.env.EXPO_PUBLIC_APP_URL && !demo && {
        intentFilters: [{
          action: 'VIEW', autoVerify: true, category: ['BROWSABLE', 'DEFAULT'],
          data: [{ scheme: 'https', host: new URL(process.env.EXPO_PUBLIC_APP_URL).host }],
        }],
      }),
      ...(process.env.GOOGLE_SERVICES_JSON && !demo && { googleServicesFile: process.env.GOOGLE_SERVICES_JSON }),
    },
    web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
    plugins: [
      ['expo-router', { root: demo ? 'src/demo/app' : 'src/app' }],
      'expo-font',
      ...(demo ? [] : [
        ['expo-location', { locationAlwaysAndWhenInUsePermission: false, locationAlwaysPermission: false, locationWhenInUsePermission: 'RoamR shows your place on the trip map, and shares it only after you choose to.' }],
        ['expo-image-picker', { photosPermission: 'RoamR adds the photo you pick to your trip.', cameraPermission: false, microphonePermission: MIC }],
        ['expo-notifications', { color: '#1DBEFC' }],
        ['@livekit/react-native-expo-plugin', { android: { audioType: 'communication' } }],
        ['@config-plugins/react-native-webrtc', { microphonePermission: MIC, cameraPermission: false }],
        '@maplibre/maplibre-react-native',
        '@react-native-community/datetimepicker',
      ]),
    ],
    // Expo needs this to send notifications to phones.
    ...(process.env.EAS_PROJECT_ID && !demo && { extra: { eas: { projectId: process.env.EAS_PROJECT_ID } } }),
    experiments: { typedRoutes: false },
  },
};
