<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { gamepad } from '$lib/gamepad.svelte';
	import { Button } from '$lib/components/ui/button';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';

	interface Props {
		title: string;
		intro?: string;
	}

	let { title, intro }: Props = $props();

	/** Esc or the controller's B button goes back to the menu, unless a dialog is open. */
	function goToMenu(): void {
		if (!document.querySelector('[role="dialog"]')) goto(resolve('/'));
	}

	$effect(() =>
		gamepad.on((button) => {
			if (button === 'b') goToMenu();
		})
	);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && goToMenu()} />

<header class="mb-8">
	<div class="-ms-3 mb-4 flex items-center justify-between gap-3">
		<Button href={resolve('/')} variant="ghost"><ArrowLeft /> Menu</Button>
		<Button href={resolve('/play')}>Play</Button>
	</div>
	<h1 class="page-title">{title}</h1>
	{#if intro}
		<p class="mt-2 max-w-[60ch] text-lg">{intro}</p>
	{/if}
</header>

<style>
	/* The same slanted, red-shadowed title as the main menu's logo. */
	.page-title {
		font-family: var(--font-display);
		font-size: clamp(3rem, 8vw, 5rem);
		font-weight: 900;
		letter-spacing: 0.03em;
		line-height: 0.9;
		text-transform: uppercase;
		transform: skewX(-7deg);
		transform-origin: left bottom;
		text-shadow: 0 3px 0 var(--blood);
	}
</style>
