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
	<div class="rounded-lg border bg-muted/30 p-3 space-y-2">
		{#if label}
			<p class="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
		{/if}

		{#if showPublic}
			<div class="space-y-1">
				<div class="flex items-center justify-between text-xs">
					<span class="font-medium text-emerald-600">Public Spending</span>
					<span class="text-emerald-600 font-mono">{trackers.publicSpending} / {trackers.publicSpendingTarget}</span>
				</div>
				<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
					<div
						class="h-full rounded-full bg-emerald-500 transition-all duration-500"
						style="width: {publicPct}%"
					></div>
				</div>
			</div>
		{/if}

		{#if showCorrupt}
			<div class="space-y-1">
				<div class="flex items-center justify-between text-xs">
					<span class="font-medium text-red-500">Corruption Fund</span>
					<span class="text-red-500 font-mono">{trackers.corruptionFund} / {trackers.corruptionFundTarget}</span>
				</div>
				<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
					<div
						class="h-full rounded-full bg-red-500 transition-all duration-500"
						style="width: {corruptPct}%"
					></div>
				</div>
			</div>
		{/if}
	</div>
{/if}
