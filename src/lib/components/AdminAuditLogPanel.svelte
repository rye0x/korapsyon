<script lang="ts">
	import type { AuditEntry, GameEvent } from '$lib/types/game';

	interface Props {
		audits: AuditEntry[];
		gameLog?: GameEvent[];
	}

	let { audits, gameLog = [] }: Props = $props();

	const reversedLog = $derived([...gameLog].reverse());

	function formatTime(ts: number): string {
		return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}
</script>

<details class="panel">
	<summary class="flex min-h-13 cursor-pointer items-center px-4 sm:px-5">
		<h2 class="text-xl">Game log ({gameLog.length})</h2>
	</summary>
	<div class="border-border space-y-5 border-t p-4 sm:p-5">
		{#if reversedLog.length === 0}
			<p class="text-muted-foreground">Nothing has happened yet.</p>
		{:else}
			<ol class="max-h-64 space-y-2 overflow-y-auto overscroll-contain">
				{#each reversedLog as entry, i (i)}
					<li class="flex items-baseline justify-between gap-3">
						<span>{entry.message}</span>
						<span class="text-muted-foreground shrink-0 text-sm tabular-nums">
							Year {entry.year}, {formatTime(entry.timestamp)}
						</span>
					</li>
				{/each}
			</ol>
		{/if}

		{#if audits.length > 0}
			<div>
				<h3 class="mb-2 text-lg">COA audits</h3>
				<ul class="space-y-2">
					{#each audits.toReversed() as entry, i (i)}
						<li class="flex justify-between gap-3">
							<span>Year {entry.year}: {entry.projectName}</span>
							<span class={entry.kickbackOccurred ? 'text-corrupt' : 'text-good'}>
								{entry.kickbackOccurred ? 'Kickback' : 'Clean'}
							</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</details>
