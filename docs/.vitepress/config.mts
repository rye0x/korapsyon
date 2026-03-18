import { defineConfig } from 'vitepress';

// https://vitepress.dev/reference/site-config
export default defineConfig({
	title: 'Korupsyon',
	description: 'docs',
	// build into SvelteKit root static folder so /docs/* is served by the app deployment
	srcDir: '.',
	// NOTE: this path is relative to the VitePress root (docs/)
	// docs/../static/docs => <repo-root>/static/docs
	outDir: '../static/docs',
	base: '/docs/',
	themeConfig: {
		// https://vitepress.dev/reference/default-theme-config
		nav: [
			{ text: 'Home', link: '/' },
			{ text: 'Examples', link: '/markdown-examples' }
		],

		sidebar: [
			{
				text: 'Exasdasdamples',
				items: [
					{ text: 'Markdown Examples', link: '/markdown-examples' },
					{ text: 'Runtime API Examples', link: '/api-examples' }
				]
			}
		],

		socialLinks: [{ icon: 'github', link: 'https://github.com/vuejs/vitepress' }]
	}
});
