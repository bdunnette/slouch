import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { NodeGlobalsPolyfillPlugin } from '@esbuild-plugins/node-globals-polyfill';
import { NodeModulesPolyfillPlugin } from '@esbuild-plugins/node-modules-polyfill';

export default defineConfig({
	plugins: [sveltekit()],
	resolve: {
		alias: {
			events: 'events'
		}
	},
	optimizeDeps: {
		esbuildOptions: {
			// Node.js global to browser globalThis polyfills
			plugins: [
				NodeGlobalsPolyfillPlugin({
					process: true,
					buffer: true
				}),
				NodeModulesPolyfillPlugin()
			]
		}
	},
	define: {
		global: 'globalThis'
	}
});
