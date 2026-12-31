<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import type { CoaReport } from '$lib/types/game';

	interface Props {
		open: boolean;
		inbox: CoaReport[];
		onClose: () => void;
	}

	let { open = $bindable(), inbox, onClose }: Props = $props();

	const sorted = $derived([...inbox].reverse());
	let selectedYear = $state<number | null>(null);

	const selectedReport = $derived(
		selectedYear != null ? inbox.find((r) => r.year === selectedYear) ?? null : sorted[0] ?? null
	);

	$effect(() => {
		if (open && sorted.length > 0) {
			selectedYear = sorted[0].year;
		}
	});
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) onClose(); }}>
	<Dialog.Content>
		<Dialog.Header class="pe-10 text-start">
			<Dialog.Title>Audit reports</Dialog.Title>
			<Dialog.Description>Only you can see these.</Dialog.Description>
		</Dialog.Header>

		{#if inbox.length === 0}
			<p>No reports yet. The moderator sends one after a project is decided.</p>
		{:else}
			<div class="flex flex-wrap gap-2">
				{#each sorted as report (report.year)}
					<Button
						size="sm"
						variant={selectedYear === report.year ? 'secondary' : 'outline'}
						aria-pressed={selectedYear === report.year}
						onclick={() => (selectedYear = report.year)}
					>
						Year {report.year}
					</Button>
				{/each}
			</div>

			{#if selectedReport}
				<div>
					<h3 class="text-xl">{selectedReport.projectName}</h3>
					<p
						class="brand-label mt-1 text-lg {selectedReport.kickbackOccurred
							? 'text-corrupt'
							: 'text-good'}"
					>
						{selectedReport.kickbackOccurred ? 'A kickback was taken' : 'No kickback'}
					</p>
					{#if selectedReport.silenced}
						<p class="mt-3">
							This report is accurate, but you were silenced. You cannot speak during Discussion this
							year.
						</p>
					{/if}
				</div>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
