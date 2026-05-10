<script lang="ts">
	import { snapshotStore } from '$lib/stores/game-snapshots.svelte';
	import { Button } from '$lib/components/ui/button';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { onMount } from 'svelte';

	interface Props {
		onUndo: () => void;
	}

	let { onUndo }: Props = $props();

	// Force re-evaluation every second so the 30s window expiry is reflected
	let tick = $state(0);

	onMount(() => {
		const timer = setInterval(() => { tick++; }, 1000);
		return () => clearInterval(timer);
	});

	const canUndo = $derived(tick >= 0 && snapshotStore.canUndo);
	const label = $derived(snapshotStore.latestLabel);
</script>

{#if canUndo}
	<Button
		variant="outline"
		size="sm"
		class="w-full gap-1.5 text-brand-crimson border-brand-crimson/30"
		onclick={onUndo}
	>
		<RotateCcw class="h-4 w-4" />
		Undo: {label}
	</Button>
{/if}
