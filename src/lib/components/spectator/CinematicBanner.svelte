<script lang="ts">
	import { spectatorFlavor } from '$lib/spectator-flavor';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import { fade } from 'svelte/transition';

	interface Props {
		event: Extract<SpectatorEvent,
			| { type: 'governance' }
			| { type: 'decision' }
			| { type: 'political-move' }
			| { type: 'crisis' }
			| { type: 'protection' }
			| { type: 'kaban-collection' }
			| { type: 'discussion-open' }
		>;
	}

	let { event }: Props = $props();

	const config = $derived(() => {
		switch (event.type) {
			case 'governance':
				return { label: 'GOVERNANCE', color: 'text-black font-bold', bg: 'bg-green-200', border: 'border-green-500/50', darkText: true };
			case 'decision':
				return { label: 'DELIBERATION', color: 'text-amber-400', bg: 'bg-amber-950/60', border: 'border-amber-500/30', darkText: false };
			case 'political-move':
				return { label: 'POLITICAL MOVE', color: 'text-violet-400', bg: 'bg-violet-950/60', border: 'border-violet-500/30', darkText: false };
			case 'crisis':
				return { label: 'CRISIS', color: 'text-red-400', bg: 'bg-red-950/60', border: 'border-red-500/30', darkText: false };
			case 'protection':
				return { label: 'BLOCKED', color: 'text-emerald-400', bg: 'bg-emerald-950/60', border: 'border-emerald-500/30', darkText: false };
			case 'kaban-collection':
				return { label: 'KABAN NG BAYAN', color: 'text-amber-500', bg: 'bg-amber-950/60', border: 'border-amber-500/30', darkText: false };
			case 'discussion-open':
				return { label: 'OPEN FLOOR', color: 'text-sky-400', bg: 'bg-sky-950/60', border: 'border-sky-500/30', darkText: false };
			default:
				return { label: 'NOTICE', color: 'text-slate-300', bg: 'bg-slate-900/60', border: 'border-slate-600/30', darkText: false };
		}
	});

	const flavor = $derived(spectatorFlavor(event.type));

	const message = $derived(() => {
		if (event.type === 'kaban-collection') {
			return `All active officials, please contribute 1 to the Kaban ng Bayan. Active count: ${event.activeCount}`;
		}
		if (event.type === 'discussion-open') {
			return 'You may now freely discuss the events of the session.';
		}
		return event.message;
	});
</script>

<div
	transition:fade={{ duration: 400 }}
	class="flex flex-col items-center justify-center text-center p-8"
>
	<div class="rounded-2xl border {config().bg} {config().border} p-8 max-w-lg w-full shadow-2xl space-y-4">
		<p class="text-xs tracking-[0.25em] uppercase {config().color} {config().darkText ? 'font-bold' : 'font-bold opacity-70'}">
			{config().label}
		</p>
		<p class="text-2xl font-bold leading-snug {config().darkText ? 'text-black' : 'text-foreground'}">
			{message()}
		</p>
		<p class="text-sm italic {config().darkText ? 'text-black font-bold' : 'text-muted-foreground'}">
			"{flavor}"
		</p>
	</div>
</div>
