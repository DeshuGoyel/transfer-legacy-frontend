/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: isSsrBuild
    ? undefined
    : {
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom', 'react-router-dom', 'react-helmet-async'],
              'motion-vendor': ['framer-motion', 'motion', 'gsap'],
              'three-vendor': ['three', '@react-three/fiber', '@react-three/drei', '@splinetool/react-spline'],
              'charts-vendor': ['recharts'],
              'crypto-vendor': ['libsodium-wrappers', '@serenity-kit/opaque'],
            },
          },
        },
      },
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e_journey.spec.ts']
  }
}));
