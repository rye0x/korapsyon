import { defineConfig } from 'vitepress';

// https://vitepress.dev/reference/site-config
export default defineConfig({
	// Internal design notes, not part of the public docs site.
	srcExclude: ['realtime-architecture.md'],
	title: 'Korapsyon',
	description: 'How to play Korapsyon — rules, roles, and mechanics.',
	srcDir: '.',
	ignoreDeadLinks: true,
	head: [
		['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }],
		['link', { rel: 'apple-touch-icon', href: '/favicon.png' }]
	],
	themeConfig: {
		logo: '/favicon.png',
		// https://vitepress.dev/reference/default-theme-config
		nav: [
			{ text: 'Home', link: 'https://playkorapsyon.com' },
			{ text: 'Play', link: 'https://playkorapsyon.com' },
		],

		sidebar: [
			{
				text: 'How to Play',
				items: [
					{ text: 'How to Play', link: '/' },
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
				text: 'Reference',
				items: [
					{ text: 'Moderator Reference', link: '/guide/moderator-reference' },
					{ text: 'Example Game', link: '/mechanics/example-game' },
				]
			},
		],

		socialLinks: [{ icon: 'github', link: 'https://github.com/rye0x/korapsyon' }]
	}
});
