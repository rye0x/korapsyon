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
		// nav: [
		// 	{ text: 'Examples', link: '/markdown-examples' }
		// ],

		sidebar: [
			{
				text: 'Getting Started',
				items: [
					{ text: 'Introduction', link: '/' },
				]
			}
		],

		socialLinks: [{ icon: 'github', link: 'https://github.com/rye0x/corruption-197' }]
	}
});
