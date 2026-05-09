<script lang="ts">
	import type { Trackers, PlayerGameState, PlayerRole } from '$lib/types/game';
	import { Button } from '$lib/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { onDestroy } from 'svelte';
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
		onEnterDayPhase?: () => void;
		onEnterNightPhase?: () => void;
	}

	let {
		trackers,
		playerStates,
		playerRoles,
		onAnnounceKaban,
		onAdvanceYear,
		onSendAudit,
		onEnterDayPhase,
		onEnterNightPhase
	}: Props = $props();

	let showAdvanceYearConfirm = $state(false);
	let advanceYearLocked = $state(true);
	let advanceYearLockTimer: ReturnType<typeof setTimeout> | null = null;

	onDestroy(() => {
		if (advanceYearLockTimer) clearTimeout(advanceYearLockTimer);
	});

	function openAdvanceYearConfirm() {
		showAdvanceYearConfirm = true;
		advanceYearLocked = true;
		if (advanceYearLockTimer) clearTimeout(advanceYearLockTimer);
		advanceYearLockTimer = setTimeout(() => { advanceYearLocked = false; }, 1000);
	}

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

	const activePlayers = $derived(
		playerRoles.filter((pr) => !playerStates[pr.participantId] || playerStates[pr.participantId]?.status === 'active')
	);

	function handleAdvanceYearConfirm() {
		showAdvanceYearConfirm = false;
		advanceYearLocked = true;
		onAdvanceYear?.();
	}
</script>

<!-- Advance Year Confirm -->
<AlertDialog.Root bind:open={showAdvanceYearConfirm}>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Advance to Year {trackers.year + 1}?</AlertDialog.Title>
				<AlertDialog.Description>
					All {activePlayers.length} active player(s) will each contribute 1 to the Kaban ng Bayan (current: {trackers.kabanNgBayan}). Suspended players will have their sentence reduced by 1 year.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel onclick={() => { showAdvanceYearConfirm = false; }}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action disabled={advanceYearLocked} onclick={handleAdvanceYearConfirm}>
					Advance to Year {trackers.year + 1}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>

<div class="rounded-lg border p-4 space-y-4">
	<h4 class="font-semibold flex items-center gap-2 text-sm">
		<TrendingUp class="h-4 w-4" />
		Game Trackers — Year {trackers.year}
	</h4>

	<!-- Kaban ng Bayan -->
	<div class="rounded-lg bg-brand-gold/10 border border-brand-gold/20 p-3 flex items-center justify-between">
		<div class="flex items-center gap-2">
			<Coins class="h-4 w-4 text-brand-gold-dark" />
			<span class="text-sm font-medium text-brand-gold-dark">Kaban ng Bayan</span>
		</div>
		<span class="font-mono font-bold text-brand-gold-dark text-lg">{trackers.kabanNgBayan}</span>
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
			<span class="font-medium text-brand-crimson">Corruption Fund</span>
			<span class="text-brand-crimson font-mono font-semibold">{trackers.corruptionFund} / {trackers.corruptionFundTarget}</span>
		</div>
		<div class="h-3 w-full overflow-hidden rounded-full bg-muted">
			<div
				class="h-full rounded-full bg-brand-crimson transition-all duration-500"
				style="width: {corruptPct}%"
			></div>
		</div>
		<p class="text-xs text-muted-foreground">{corruptPct}% to Bad win</p>
	</div>

	<!-- Player status summary -->
	{#if suspendedPlayers.length > 0 || eliminatedPlayers.length > 0}
		<div class="space-y-1 pt-1 border-t">
			{#if suspendedPlayers.length > 0}
				<p class="text-xs font-medium text-brand-gold-dark flex items-center gap-1">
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
				<p class="text-xs font-medium text-brand-crimson flex items-center gap-1">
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
		<div class="grid grid-cols-2 gap-2">
			<Button variant="outline" size="sm" class="gap-1 text-brand-gold-dark border-brand-gold/30 hover:bg-brand-gold/5" onclick={onEnterDayPhase}>
				Day Phase
			</Button>
			<Button variant="outline" size="sm" class="gap-1 text-brand-indigo border-brand-indigo/30 hover:bg-brand-indigo/5" onclick={onEnterNightPhase}>
				Night Phase
			</Button>
		</div>
		<Button variant="outline" size="sm" class="w-full gap-2" onclick={openAdvanceYearConfirm}>
			<TrendingUp class="h-4 w-4" />
			Advance to Year {trackers.year + 1}
		</Button>
		<Button variant="outline" size="sm" class="w-full gap-2" onclick={onSendAudit}>
			Send Audit to COA
		</Button>
		<Button variant="ghost" size="sm" class="w-full gap-2 text-brand-gold-dark" onclick={onAnnounceKaban}>
			<Coins class="h-4 w-4" />
			Announce Kaban ({trackers.kabanNgBayan})
		</Button>
	</div>
</div>
