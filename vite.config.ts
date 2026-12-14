import path from 'node:path'
import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	// `/` locally, `/<repo>/` for GH Pages (build:pages sets VITE_BASE).
	base: process.env.VITE_BASE ?? '/',
	build: {
		outDir: 'dist',
		sourcemap: true
	},
	plugins: [react(), tailwind()],
	resolve: {
		alias: {
			'~': path.resolve(import.meta.dirname, 'src')
		}
	},
	test: {
		environment: 'jsdom',
		globals: true,
		setupFiles: ['./__tests__/setup.ts'],
		include: ['__tests__/**/*.test.{ts,tsx}']
	}
})
