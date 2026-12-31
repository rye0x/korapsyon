<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/seal.webp';
	import { dev } from '$app/environment';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { injectAnalytics } from '@vercel/analytics/sveltekit';
	import { settings } from '$lib/settings.svelte';

	injectAnalytics({ mode: dev ? 'development' : 'production' });

	let { children } = $props();

	const TITLE_SCREEN_COLOR = '#0a0e12';

	/** Menus and info pages are always dark. A room sets its own Day or Night look. */
	afterNavigate(() => {
		if (page.url.pathname.includes('/room/')) return;
		document.documentElement.classList.add('dark');
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', TITLE_SCREEN_COLOR);
	});

	onMount(settings.apply);
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
