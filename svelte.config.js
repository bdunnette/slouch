import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      fallback: "index.html",
      strict: false,
    }),
    appDir: "app",
    paths: {
      relative: true,
    },
    version: {
      pollInterval: 0,
    },
    prerender: {
      handleUnseenRoutes: "ignore",
    },
  },
};

export default config;
