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
				return { label: 'GOVERNANCE', color: 'text-brand-navy font-bold', bg: 'bg-emerald-100', border: 'border-emerald-600/50', darkText: true };
			case 'decision':
				return { label: 'DELIBERATION', color: 'text-brand-gold-dark', bg: 'bg-[#1f1908]/60', border: 'border-brand-gold/30', darkText: false };
			case 'political-move':
				return { label: 'POLITICAL MOVE', color: 'text-brand-crimson', bg: 'bg-[#100a1f]/60', border: 'border-brand-crimson/30', darkText: false };
			case 'crisis':
				return { label: 'CRISIS', color: 'text-brand-crimson', bg: 'bg-[#1a0a08]/60', border: 'border-brand-crimson/30', darkText: false };
			case 'protection':
				return { label: 'BLOCKED', color: 'text-emerald-400', bg: 'bg-[#0a1a10]/60', border: 'border-emerald-500/30', darkText: false };
			case 'kaban-collection':
				return { label: 'KABAN NG BAYAN', color: 'text-brand-gold-dark', bg: 'bg-[#1f1908]/60', border: 'border-brand-gold/30', darkText: false };
			case 'discussion-open':
				return { label: 'OPEN FLOOR', color: 'text-brand-indigo', bg: 'bg-[#0a0e1f]/60', border: 'border-brand-indigo/30', darkText: false };
			default:
				return { label: 'NOTICE', color: 'text-brand-parchment/85', bg: 'bg-brand-navy/60', border: 'border-brand-parchment/15', darkText: false };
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
