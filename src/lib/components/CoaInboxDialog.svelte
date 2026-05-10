<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import type { CoaReport } from '$lib/types/game';
	import FileText from '@lucide/svelte/icons/file-text';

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
	<Dialog.Portal>
		<Dialog.Overlay />
		<Dialog.Content class="max-w-lg">
			<Dialog.Header>
				<Dialog.Title class="flex items-center gap-2">
					<FileText class="h-5 w-5 text-brand-indigo" />
					COA Inbox — Audit Reports
				</Dialog.Title>
				<Dialog.Description>
					Financial intelligence received from the Moderator.
				</Dialog.Description>
			</Dialog.Header>

			{#if inbox.length === 0}
				<div class="py-8 text-center text-muted-foreground text-sm">
					No audit reports received yet.
				</div>
			{:else}
				<!-- Year tabs -->
				<div class="flex gap-1 flex-wrap mb-3">
					{#each sorted as report (report.year)}
						<button
							class="rounded px-2 py-1 text-xs border transition-colors {selectedYear === report.year ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted border-transparent'}"
							onclick={() => { selectedYear = report.year; }}
						>
							Year {report.year}
						</button>
					{/each}
				</div>

				{#if selectedReport}
					<div class="space-y-3 text-sm">
						<h3 class="font-semibold">Year {selectedReport.year} Audit Report</h3>

						{#if selectedReport.silenced}
							<div class="rounded-lg border border-brand-crimson/30 bg-brand-crimson/10 p-3 text-xs text-brand-crimson">
								<p class="font-semibold">⚠ You have been silenced (Suhol) this round.</p>
								<p class="mt-1 text-muted-foreground">
									The audit below is accurate, but you cannot speak or discuss during the public
									Discussion phase this year.
								</p>
							</div>
						{/if}

						<div class="rounded-lg border p-3 space-y-1">
							<p class="font-medium">Project: {selectedReport.projectName}</p>
							<p class="text-xs flex items-center gap-1 mt-1">
								Kickback:
								{#if selectedReport.kickbackOccurred}
									<span class="text-brand-crimson font-semibold">YES — Corruption detected</span>
								{:else}
									<span class="text-emerald-600 font-semibold">NO</span>
								{/if}
							</p>
						</div>
					</div>
				{/if}
			{/if}

			<Dialog.Footer>
				<button
					class="rounded-md border px-4 py-2 text-sm hover:bg-muted transition-colors"
					onclick={onClose}
				>Close</button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
