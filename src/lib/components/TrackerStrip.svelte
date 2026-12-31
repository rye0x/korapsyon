<script lang="ts">
	import type { Trackers } from '$lib/types/game';
	import TrackerBar from '$lib/components/TrackerBar.svelte';

	interface Props {
		trackers: Trackers;
		showPublic?: boolean;
		showCorrupt?: boolean;
	}

	let { trackers, showPublic = false, showCorrupt = false }: Props = $props();
</script>

{#if showPublic || showCorrupt}
	<div class="panel space-y-4 p-4">
		{#if showPublic}
			<TrackerBar
				label="Public Spending"
				value={trackers.publicSpending}
				target={trackers.publicSpendingTarget}
				tone="good"
			/>
		{/if}
		{#if showCorrupt}
			<TrackerBar
				label="Corruption Fund"
				value={trackers.corruptionFund}
				target={trackers.corruptionFundTarget}
				tone="corrupt"
			/>
		{/if}
	</div>
{/if}
