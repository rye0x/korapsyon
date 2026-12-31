<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { CinematicOverlay } from '$lib/types/game';
	import { tagalogYear, tagalogPhaseLabel, tagalogPhaseSublabel } from '$lib/i18n';
	import SkyBackdrop from './SkyBackdrop.svelte';

	interface Props {
		overlay: CinematicOverlay;
	}

	let { overlay }: Props = $props();

	const isNight = $derived(overlay.type === 'phase-banner' && overlay.phase === 'night');

	const banner = $derived.by(() => {
		switch (overlay.type) {
			case 'phase-banner':
				return {
					title: tagalogPhaseLabel(overlay.phase),
					detail: `${tagalogYear(overlay.year)}. ${tagalogPhaseSublabel(overlay.phase)}`
				};
			case 'year-banner':
				return { title: tagalogYear(overlay.year), detail: 'Bagong kabanata ang nagsisimula' };
			case 'intro-countdown':
				return { title: String(overlay.count), detail: 'Magsisimula na' };
			default:
				return null;
		}
	});
</script>

{#if banner}
	<div
		transition:fade={{ duration: 250 }}
		class="fixed inset-0 isolate z-50 grid justify-items-center px-6 pt-[22svh] text-center {isNight
			? 'text-sun'
			: 'text-night'}"
		role="status"
	>
		<SkyBackdrop {isNight} />
		<div>
			<h1 class="text-[clamp(3.25rem,14vw,9rem)] leading-[0.95] font-extrabold tracking-tight">
				{banner.title}
			</h1>
			<p class="mt-4 text-xl sm:text-3xl {isNight ? 'text-cream' : ''}">{banner.detail}</p>
		</div>
	</div>
{/if}
