<script lang="ts">
	import { spectatorFlavor } from '$lib/spectator-flavor';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import { fade } from 'svelte/transition';

	interface Props {
		event: Extract<
			SpectatorEvent,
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

	type BannerType = Props['event']['type'];

	const LABEL: Record<BannerType, string> = {
		governance: 'Pamamahala',
		decision: 'Deliberasyon',
		'political-move': 'Lihim na hakbang',
		crisis: 'Krisis',
		protection: 'Proteksiyon',
		'kaban-collection': 'Kaban ng Bayan',
		'discussion-open': 'Bukas na diskusyon'
	};

	const isAlarming = $derived(event.type === 'crisis' || event.type === 'political-move');
	const flavor = $derived(spectatorFlavor(event.type));

	const message = $derived.by(() => {
		if (event.type === 'kaban-collection') {
			return `Lahat ng aktibong opisyal, mag-ambag ng 1 sa Kaban ng Bayan. Bilang ng aktibo: ${event.activeCount}.`;
		}
		if (event.type === 'discussion-open') {
			return 'Maaari na ninyong pag-usapan ang mga nangyayari sa ating Bayan.';
		}
		return event.message;
	});
</script>

<div in:fade={{ duration: 250 }} class="max-w-5xl p-6 text-center">
	<p class="brand-label text-2xl {isAlarming ? 'text-corrupt' : 'text-kaban'}">
		{LABEL[event.type]}
	</p>
	<h1 class="mt-2 text-4xl font-black uppercase sm:text-7xl">{message}</h1>
	<p class="mt-5 text-xl sm:text-2xl">“{flavor}”</p>
</div>
