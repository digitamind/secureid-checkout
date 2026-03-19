import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        allowedHosts: [
            'otto-interventional-mercilessly.ngrok-free.dev',
            '.ngrok-free.dev',
            '.ngrok.io',
        ],
        proxy: {
            '/api': {
                target: 'http://localhost:16767',
                changeOrigin: true,
            },
        },
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: './src/test/setup.ts',
    },
});
