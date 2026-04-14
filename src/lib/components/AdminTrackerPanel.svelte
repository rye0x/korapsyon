<script lang="ts">
	import type { Trackers, PlayerGameState, PlayerRole } from '$lib/types/game';
	import { Button } from '$lib/components/ui/button';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import Coins from '@lucide/svelte/icons/coins';
	import AlertTriangle from '@lucide/svelte/icons/alert-triangle';

	interface Props {
		trackers: Trackers;
		playerStates: Record<string, PlayerGameState>;
		playerRoles: PlayerRole[];
		onAnnounceKaban?: () => void;
		onAdvanceYear?: () => void;
		onSendAudit?: () => void;
	}

	let {
		trackers,
		playerStates,
		playerRoles,
		onAnnounceKaban,
		onAdvanceYear,
		onSendAudit
	}: Props = $props();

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

	const suspendedPlayers = $derived(
		playerRoles.filter((pr) => playerStates[pr.participantId]?.status === 'suspended')
	);
	const eliminatedPlayers = $derived(
		playerRoles.filter((pr) => playerStates[pr.participantId]?.status === 'eliminated')
	);
</script>

<div class="rounded-lg border p-4 space-y-4">
	<h4 class="font-semibold flex items-center gap-2 text-sm">
		<TrendingUp class="h-4 w-4" />
		Game Trackers — Year {trackers.year}
	</h4>

	<!-- Kaban ng Bayan -->
	<div class="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 flex items-center justify-between">
		<div class="flex items-center gap-2">
			<Coins class="h-4 w-4 text-amber-500" />
			<span class="text-sm font-medium text-amber-600">Kaban ng Bayan</span>
		</div>
		<span class="font-mono font-bold text-amber-600 text-lg">{trackers.kabanNgBayan}</span>
	</div>

	<!-- Public Spending -->
	<div class="space-y-1">
		<div class="flex items-center justify-between text-xs">
			<span class="font-medium text-emerald-600">Public Spending Threshold</span>
			<span class="text-emerald-600 font-mono font-semibold">{trackers.publicSpending} / {trackers.publicSpendingTarget}</span>
		</div>
		<div class="h-3 w-full overflow-hidden rounded-full bg-muted">
			<div
				class="h-full rounded-full bg-emerald-500 transition-all duration-500"
				style="width: {publicPct}%"
			></div>
		</div>
		<p class="text-xs text-muted-foreground">{publicPct}% to Good win</p>
	</div>

	<!-- Corruption Fund -->
	<div class="space-y-1">
		<div class="flex items-center justify-between text-xs">
			<span class="font-medium text-red-500">Corruption Fund</span>
			<span class="text-red-500 font-mono font-semibold">{trackers.corruptionFund} / {trackers.corruptionFundTarget}</span>
		</div>
		<div class="h-3 w-full overflow-hidden rounded-full bg-muted">
			<div
				class="h-full rounded-full bg-red-500 transition-all duration-500"
				style="width: {corruptPct}%"
			></div>
		</div>
		<p class="text-xs text-muted-foreground">{corruptPct}% to Bad win</p>
	</div>

	<!-- Player status summary -->
	{#if suspendedPlayers.length > 0 || eliminatedPlayers.length > 0}
		<div class="space-y-1 pt-1 border-t">
			{#if suspendedPlayers.length > 0}
				<p class="text-xs font-medium text-amber-600 flex items-center gap-1">
					<AlertTriangle class="h-3 w-3" />
					Suspended ({suspendedPlayers.length})
				</p>
				{#each suspendedPlayers as pr}
					<p class="text-xs text-muted-foreground pl-4">
						{pr.participantName} — {playerStates[pr.participantId]?.jailYearsRemaining ?? 0}yr remaining
					</p>
				{/each}
			{/if}
			{#if eliminatedPlayers.length > 0}
				<p class="text-xs font-medium text-red-500 flex items-center gap-1">
					<AlertTriangle class="h-3 w-3" />
					Eliminated ({eliminatedPlayers.length})
				</p>
				{#each eliminatedPlayers as pr}
					<p class="text-xs text-muted-foreground pl-4">{pr.participantName}</p>
				{/each}
			{/if}
		</div>
	{/if}

	<!-- Actions -->
	<div class="space-y-2 pt-1 border-t">
		<Button variant="outline" size="sm" class="w-full gap-2" onclick={onAdvanceYear}>
			<TrendingUp class="h-4 w-4" />
			Advance to Year {trackers.year + 1}
		</Button>
		<Button variant="outline" size="sm" class="w-full gap-2" onclick={onSendAudit}>
			Send Audit to COA
		</Button>
		<Button variant="ghost" size="sm" class="w-full gap-2 text-amber-600" onclick={onAnnounceKaban}>
			<Coins class="h-4 w-4" />
			Announce Kaban ({trackers.kabanNgBayan})
		</Button>
	</div>
</div>
