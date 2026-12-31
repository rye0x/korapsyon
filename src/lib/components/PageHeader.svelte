<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';

	interface Props {
		title: string;
		intro?: string;
	}

	let { title, intro }: Props = $props();
</script>

<header class="mb-8">
	<div class="-ms-3 mb-4 flex items-center justify-between gap-3">
		<Button href={resolve('/')} variant="ghost"><ArrowLeft /> Menu</Button>
		<Button href={resolve('/play')}>Play</Button>
	</div>
	<h1 class="text-5xl font-extrabold tracking-tight sm:text-6xl">{title}</h1>
	{#if intro}
		<p class="mt-2 max-w-[60ch] text-lg">{intro}</p>
	{/if}
</header>
