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
					{ text: 'Overview', link: '/' },
					{ text: 'Roles', link: '/guide/roles' },
					{ text: 'Win Conditions', link: '/guide/win-conditions' },
					{ text: 'Treasury (Kaban ng Bayan)', link: '/mechanics/treasury' },
					{ text: 'Projects', link: '/mechanics/projects' },
					{ text: 'Kickbacks', link: '/mechanics/kickbacks' },
					{ text: 'Jail System', link: '/mechanics/jail' },
					{ text: 'Presidential Term', link: '/mechanics/presidency' },
				]
			},
			{
				text: 'Mechanics',
				items: [
					{ text: 'Game Flow', link: '/guide/game-flow' },
					{ text: 'Moderator Reference', link: '/guide/moderator-reference' },
				]
			},
			{
				text: 'Example Game',
				items: [
					{ text: 'Example Game', link: '/example-game' },
				]
			}
		],

		socialLinks: [{ icon: 'github', link: 'https://github.com/rye0x/corruption-197' }]
	}
});
