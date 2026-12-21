import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.tableback.app',
  appName: 'TableBack',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
