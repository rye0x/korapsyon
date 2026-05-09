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
				label: isDay ? 'Day Phase' : 'Night Phase',
				sublabel: isDay ? 'The session is in order' : 'The shadows stir',
				color: isDay
					? 'text-[color:var(--color-brand-gold)]'
					: 'text-[color:var(--color-brand-parchment)]',
				subColor: isDay
					? 'text-[color:var(--color-brand-parchment)]/75'
					: 'text-[color:var(--color-brand-parchment)]/85',
				bg: isDay ? 'bg-[color:var(--color-brand-navy)]/85' : 'bg-[#0a0b16]/90',
				border: isDay
					? 'border-[color:var(--color-brand-gold)]/40'
					: 'border-[color:var(--color-brand-indigo)]/60',
				year: `Year ${overlay.year}`
			};
		}
		if (overlay.type === 'year-banner') {
			return {
				label: `Year ${overlay.year}`,
				sublabel: 'A new chapter begins',
				color: 'text-[color:var(--color-brand-gold)]',
				subColor: 'text-[color:var(--color-brand-parchment)]/75',
				bg: 'bg-[color:var(--color-brand-navy)]/85',
				border: 'border-[color:var(--color-brand-gold)]/40',
				year: null
			};
		}
		if (overlay.type === 'intro-slide') {
			return {
				label: overlay.teamLabel,
				sublabel: overlay.players.join(' · '),
				color: 'text-[color:var(--color-brand-gold)]',
				subColor: 'text-[color:var(--color-brand-parchment)]/80',
				bg: 'bg-[color:var(--color-brand-navy)]/85',
				border: 'border-[color:var(--color-brand-gold)]/40',
				year: null
			};
		}
		if (overlay.type === 'intro-countdown') {
			return {
				label: String(overlay.count),
				sublabel: 'Game begins in…',
				color: 'text-[color:var(--color-brand-gold)]',
				subColor: 'text-[color:var(--color-brand-parchment)]/75',
				bg: 'bg-[color:var(--color-brand-navy)]/90',
				border: 'border-[color:var(--color-brand-gold)]/50',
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
			class="mx-4 w-full max-w-sm rounded-2xl border {config()!.border} bg-[color:var(--color-brand-navy)]/40 p-12 text-center shadow-seal"
		>
			{#if overlay.type === 'phase-banner'}
				<p class="brand-label mb-2 text-[0.65rem] tracking-[0.3em] text-[color:var(--color-brand-parchment)]/55">
					{overlay.year ? `Year ${overlay.year}` : ''}
				</p>
			{/if}
			<h1 class="brand-display text-5xl leading-none {config()!.color}">
				{config()!.label}
			</h1>
			<p class="mt-3 text-sm italic {config()!.subColor}">{config()!.sublabel}</p>
		</div>
	</div>
{/if}
