import vercel from '@sveltejs/adapter-vercel'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

// https://kit.svelte.dev/docs/integrations
const config = {
	preprocess: vitePreprocess({ scss: true }),
	kit: {
		adapter: vercel(),
		// agent-mcp: OAuth token posts from Claude/Grok omit Origin; SK treats that as cross-site.
		csrf: { trustedOrigins: ['*'] }
	},
	compilerOptions: {
		warningFilter: (warning) => {
			return !warning.filename?.includes('node_modules') 
				&& !warning.code.startsWith('a11y') 
				&& warning.code !== 'css_unused_selector'
		}
	}
};

export default config
