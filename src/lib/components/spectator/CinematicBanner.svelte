<script lang="ts">
	import { spectatorFlavor } from '$lib/spectator-flavor';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import { fade, fly } from 'svelte/transition';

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
				return {
					label: 'PAMAMAHALA',
					accent: 'var(--color-brand-indigo)',
					message: 'var(--color-brand-navy)'
				};
			case 'decision':
				return {
					label: 'DELIBERASYON',
					accent: 'var(--color-brand-gold-dark)',
					message: 'var(--color-brand-navy)'
				};
			case 'political-move':
				return {
					label: 'LIHIM NA HAKBANG',
					accent: 'var(--color-brand-crimson)',
					message: 'var(--color-brand-crimson)'
				};
			case 'crisis':
				return {
					label: 'KRISIS',
					accent: 'var(--color-brand-crimson)',
					message: 'var(--color-brand-crimson)'
				};
			case 'protection':
				return {
					label: 'PROTEKSIYON',
					accent: '#0f5132',
					message: '#0f5132'
				};
			case 'kaban-collection':
				return {
					label: 'KABAN NG BAYAN',
					accent: 'var(--color-brand-gold-dark)',
					message: 'var(--color-brand-navy)'
				};
			case 'discussion-open':
				return {
					label: 'BUKAS NA DISKUSYON',
					accent: 'var(--color-brand-indigo)',
					message: 'var(--color-brand-indigo)'
				};
			default:
				return {
					label: 'PAALALA',
					accent: 'var(--color-brand-navy)',
					message: 'var(--color-brand-navy)'
				};
		}
	});

	const flavor = $derived(spectatorFlavor(event.type));

	const message = $derived(() => {
		if (event.type === 'kaban-collection') {
			return `Lahat ng aktibong opisyal, mag-ambag ng 1 sa Kaban ng Bayan. Bilang ng aktibo: ${event.activeCount}.`;
		}
		if (event.type === 'discussion-open') {
			return 'Maaari na ninyong pag-usapan nang malaya ang mga nangyayari sa sesyon.';
		}
		return event.message;
	});
</script>

<div
	transition:fade={{ duration: 350 }}
	class="flex h-full w-full flex-col items-center justify-center gap-5 px-6 py-6 text-center"
>
	<p
		in:fly={{ y: -6, duration: 300 }}
		class="brand-label text-lg tracking-[0.32em] sm:text-2xl md:text-3xl"
		style="color: {config().accent};"
	>
		{config().label}
	</p>

	<h1
		in:fly={{ y: 8, duration: 350, delay: 80 }}
		class="brand-display max-w-6xl text-balance text-4xl uppercase leading-tight sm:text-6xl md:text-7xl"
		style="color: {config().message};"
	>
		{message()}
	</h1>

	<p
		in:fly={{ y: 6, duration: 300, delay: 160 }}
		class="max-w-3xl text-base italic text-muted-foreground sm:text-xl md:text-2xl"
	>
		"{flavor}"
	</p>
</div>
