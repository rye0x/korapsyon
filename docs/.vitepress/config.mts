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
	ignoreDeadLinks: true,
	themeConfig: {
		// https://vitepress.dev/reference/default-theme-config
		nav: [
			{ text: 'Home', link: '../' },
			{ text: 'Play', link: 'https://playkorapsyon.com' },
		],

		sidebar: [
			{
				text: 'Getting Started',
				items: [
					{ text: 'Overview', link: '/' },
					{ text: 'Roles', link: '/guide/roles' },
					{ text: 'Presidential Term', link: '/mechanics/presidency' },
					{ text: 'Treasury (Kaban ng Bayan)', link: '/mechanics/treasury' },
					{ text: 'Projects', link: '/mechanics/projects' },
					{ text: 'Kickbacks', link: '/mechanics/kickbacks' },
					{ text: 'Jail System', link: '/mechanics/jail' },
					{ text: 'How to Win?', link: '/guide/win-conditions' },
				]
			},
			{
				text: 'Mechanics',
				items: [
					{ text: 'Moderator Reference', link: '/guide/moderator-reference' },
					{ text: 'Example Game', link: '/mechanics/example-game' },
				]
			},
		],

		socialLinks: [{ icon: 'github', link: 'https://github.com/rye0x/corruption-197' }]
	}
});
