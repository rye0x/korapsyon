<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import type { CinematicOverlay } from '$lib/types/game';
	import { tagalogYear, tagalogPhaseLabel, tagalogPhaseSublabel } from '$lib/i18n';

	interface Props {
		overlay: CinematicOverlay;
	}

	let { overlay }: Props = $props();

	const config = $derived(() => {
		if (overlay.type === 'phase-banner') {
			const isDay = overlay.phase === 'day';
			return {
				label: tagalogPhaseLabel(overlay.phase),
				sublabel: tagalogPhaseSublabel(overlay.phase),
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
				year: tagalogYear(overlay.year)
			};
		}
		if (overlay.type === 'year-banner') {
			return {
				label: tagalogYear(overlay.year),
				sublabel: 'Bagong kabanata ang nagsisimula',
				color: 'text-[color:var(--color-brand-gold)]',
				subColor: 'text-[color:var(--color-brand-parchment)]/75',
				bg: 'bg-[color:var(--color-brand-navy)]/85',
				border: 'border-[color:var(--color-brand-gold)]/40',
				year: null
			};
		}
		if (overlay.type === 'intro-countdown') {
			return {
				label: String(overlay.count),
				sublabel: 'Magsisimula sa…',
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
			class="mx-4 w-full max-w-md min-w-0 rounded-2xl border {config()!.border} bg-[color:var(--color-brand-navy)]/40 px-6 py-8 sm:px-10 sm:py-12 text-center shadow-seal"
		>
			{#if overlay.type === 'phase-banner'}
				<p class="brand-label mb-2 text-[0.65rem] tracking-[0.3em] text-[color:var(--color-brand-parchment)]/55 break-words">
					{config()!.year ?? ''}
				</p>
			{/if}
			<h1
				class="brand-display uppercase leading-tight break-words text-balance {config()!.color}"
				style="font-size: clamp(1.75rem, 8vw, 3rem);"
			>
				{config()!.label}
			</h1>
			<p class="mt-3 text-sm italic break-words {config()!.subColor}">{config()!.sublabel}</p>
		</div>
	</div>
{/if}
