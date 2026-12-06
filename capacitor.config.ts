import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.daniel550.scentlab',
  appName: 'SCENTLAB',
  webDir: 'dist',
  backgroundColor: '#080C16',
  android: { allowMixedContent: false },
  ios: { contentInset: 'automatic', preferredContentMode: 'mobile' },
};

export default config;
