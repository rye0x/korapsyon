<script lang="ts">
	import type { Trackers } from '$lib/types/game';

	interface Props {
		trackers: Trackers;
		showPublic?: boolean;
		showCorrupt?: boolean;
		label?: string;
	}

	let { trackers, showPublic = false, showCorrupt = false, label = '' }: Props = $props();

	const publicPct = $derived(
		trackers.publicSpendingTarget > 0
			? Math.min(100, Math.round((trackers.publicSpending / trackers.publicSpendingTarget) * 100))
			: 0
	);
	const corruptPct = $derived(
		trackers.corruptionFundTarget > 0
			? Math.min(100, Math.round((trackers.corruptionFund / trackers.corruptionFundTarget) * 100))
			: 0
	);
</script>

{#if showPublic || showCorrupt}
	<div class="border-border/60 bg-muted/40 space-y-2 rounded-lg border p-3">
		{#if label}
			<p class="brand-label text-muted-foreground text-[0.65rem]">{label}</p>
		{/if}

		{#if showPublic}
			<div class="space-y-1">
				<div class="flex items-center justify-between text-xs">
					<span class="brand-label text-emerald-700">Public Spending</span>
					<span class="font-mono text-emerald-700"
						>{trackers.publicSpending} / {trackers.publicSpendingTarget}</span
					>
				</div>
				<div class="bg-muted h-2 w-full overflow-hidden rounded-full">
					<div
						class="h-full rounded-full bg-emerald-600 transition-all duration-500"
						style="width: {publicPct}%"
					></div>
				</div>
			</div>
		{/if}

		{#if showCorrupt}
			<div class="space-y-1">
				<div class="flex items-center justify-between text-xs">
					<span class="brand-label text-[color:var(--color-brand-crimson)]">Corruption Fund</span>
					<span class="font-mono text-[color:var(--color-brand-crimson)]"
						>{trackers.corruptionFund} / {trackers.corruptionFundTarget}</span
					>
				</div>
				<div class="bg-muted h-2 w-full overflow-hidden rounded-full">
					<div
						class="h-full rounded-full bg-[color:var(--color-brand-crimson)] transition-all duration-500"
						style="width: {corruptPct}%"
					></div>
				</div>
			</div>
		{/if}
	</div>
{/if}
