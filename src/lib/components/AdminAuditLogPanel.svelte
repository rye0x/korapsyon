<script lang="ts">
	import type { AuditEntry, GameEvent } from '$lib/types/game';
	import ClipboardList from '@lucide/svelte/icons/clipboard-list';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import CheckCircle from '@lucide/svelte/icons/check-circle';
	import AlertTriangle from '@lucide/svelte/icons/alert-triangle';

	interface Props {
		audits: AuditEntry[];
		gameLog?: GameEvent[];
	}

	let { audits, gameLog = [] }: Props = $props();

	let expanded = $state(false);

	const reversedLog = $derived([...gameLog].reverse());

	const categoryColor: Record<GameEvent['category'], string> = {
		steal: 'text-purple-400',
		ability: 'text-brand-crimson',
		project: 'text-brand-indigo',
		jail: 'text-brand-gold-dark',
		year: 'text-emerald-400',
		win: 'text-brand-gold-dark'
	};

	function formatTime(ts: number): string {
		return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
	}
</script>

<div class="rounded-lg border">
	<button
		class="flex w-full items-center justify-between p-3 text-left hover:bg-muted/40 transition-colors"
		onclick={() => { expanded = !expanded; }}
	>
		<h4 class="font-medium flex items-center gap-2 text-sm">
			<ClipboardList class="h-4 w-4 text-muted-foreground" />
			Logs
			{#if gameLog.length > 0}
				<span class="rounded-full bg-muted px-1.5 py-0.5 text-xs font-mono">{gameLog.length}</span>
			{/if}
		</h4>
		{#if expanded}
			<ChevronUp class="h-4 w-4 text-muted-foreground shrink-0" />
		{:else}
			<ChevronDown class="h-4 w-4 text-muted-foreground shrink-0" />
		{/if}
	</button>

	{#if expanded}
		<div class="border-t divide-y">
			<!-- Action history -->
			<div class="p-3 space-y-1">
				<p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Action History</p>
				{#if reversedLog.length === 0}
					<p class="text-xs text-muted-foreground italic text-center py-1">No actions yet</p>
				{:else}
					<div class="space-y-1 max-h-40 overflow-y-auto pr-1">
						{#each reversedLog as entry}
							<div class="flex items-baseline justify-between gap-2 text-xs">
								<span class="{categoryColor[entry.category]} font-medium flex-1 min-w-0 truncate">
									{entry.message}
								</span>
								<span class="text-muted-foreground shrink-0 font-mono">
									Y{entry.year} {formatTime(entry.timestamp)}
								</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- COA audit entries -->
			{#if audits.length > 0}
				<div class="p-3 space-y-1.5">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">COA Audit Trail</p>
					<div class="space-y-1.5 max-h-40 overflow-y-auto pr-1">
						{#each [...audits].reverse() as entry}
							<div class="flex items-start justify-between rounded-md border bg-muted/20 px-3 py-2 text-xs gap-3">
								<div class="min-w-0">
									<p class="font-medium truncate">{entry.projectName}</p>
									<p class="text-muted-foreground">Year {entry.year}</p>
								</div>
								<div class="shrink-0 flex items-center gap-1">
									{#if entry.kickbackOccurred}
										<AlertTriangle class="h-3.5 w-3.5 text-brand-crimson" />
										<span class="text-brand-crimson font-medium">Kickback</span>
									{:else}
										<CheckCircle class="h-3.5 w-3.5 text-emerald-400" />
										<span class="text-emerald-400 font-medium">Clean</span>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>
