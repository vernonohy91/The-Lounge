import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thelounge.circle',
  appName: 'The Lounge',
  webDir: 'dist',
  android: {
    allowMixedContent: false
  }
};

export default config;
