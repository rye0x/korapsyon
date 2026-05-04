<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import type { CinematicOverlay } from '$lib/types/game';

	interface Props {
		overlay: CinematicOverlay;
	}

	let { overlay }: Props = $props();

	const config = $derived(() => {
		if (overlay.type === 'phase-banner') {
			const isDay = overlay.phase === 'day';
			return {
				label: isDay ? 'DAY PHASE' : 'NIGHT PHASE',
				sublabel: isDay ? 'The session is in order' : 'The shadows stir',
				color: isDay ? 'text-amber-300' : 'text-black',
				subColor: isDay ? 'text-muted-foreground' : 'text-black font-bold',
				bg: isDay ? 'bg-amber-950/70' : 'bg-indigo-950/70',
				border: isDay ? 'border-amber-500/30' : 'border-indigo-500/30',
				year: `Year ${overlay.year}`
			};
		}
		if (overlay.type === 'year-banner') {
			return {
				label: `YEAR ${overlay.year}`,
				sublabel: 'A new chapter begins',
				color: 'text-primary',
				subColor: 'text-muted-foreground',
				bg: 'bg-background/70',
				border: 'border-primary/30',
				year: null
			};
		}
		if (overlay.type === 'intro-slide') {
			return {
				label: overlay.teamLabel.toUpperCase(),
				sublabel: overlay.players.join(' · '),
				color: 'text-primary',
				subColor: 'text-muted-foreground',
				bg: 'bg-background/70',
				border: 'border-primary/30',
				year: null
			};
		}
		if (overlay.type === 'intro-countdown') {
			return {
				label: String(overlay.count),
				sublabel: 'Game begins in…',
				color: 'text-primary',
				subColor: 'text-muted-foreground',
				bg: 'bg-background/80',
				border: 'border-primary/40',
				year: null
			};
		}
		return null;
	});
</script>

{#if config()}
	<div
		transition:fade={{ duration: 300 }}
		class="fixed inset-0 z-50 flex items-center justify-center {config()!.bg} backdrop-blur-sm"
	>
		<div
			in:scale={{ duration: 400, start: 0.85 }}
			class="rounded-2xl border {config()!.border} bg-background/20 p-12 text-center shadow-2xl max-w-sm w-full mx-4"
		>
			{#if overlay.type === 'phase-banner'}
				<p class="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-2">{overlay.year ? `Year ${overlay.year}` : ''}</p>
			{/if}
			<h1 class="text-5xl font-black tracking-tight {config()!.color} leading-none">
				{config()!.label}
			</h1>
			<p class="mt-3 text-sm {config()!.subColor}">{config()!.sublabel}</p>
		</div>
	</div>
{/if}
