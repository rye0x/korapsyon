<script lang="ts">
	import type { GamePhase, Trackers, PlayerGameState, PlayerRole } from '$lib/types/game';
	import { Button } from '$lib/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { onDestroy } from 'svelte';
	import Sun from '@lucide/svelte/icons/sun';
	import Moon from '@lucide/svelte/icons/moon';
	import TrackerBar from '$lib/components/TrackerBar.svelte';

	interface Props {
		phase: GamePhase;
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
		phase,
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
					Each of the {activePlayers.length} active players pays 1 into the Kaban ng Bayan, which now holds {trackers.kabanNgBayan}. Jailed players serve one more year.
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

<section class="panel space-y-5 p-4 sm:p-5">
	<div class="flex items-end justify-between gap-4">
		<h2 class="text-4xl font-extrabold">Year {trackers.year}</h2>
		<p class="text-kaban text-right leading-tight">
			<span class="brand-label block">Kaban ng Bayan</span>
			<span class="figure text-3xl">{trackers.kabanNgBayan}</span>
		</p>
	</div>

	<div class="grid grid-cols-2 gap-2">
		<Button
			size="lg"
			variant={phase === 'day' ? 'secondary' : 'outline'}
			aria-pressed={phase === 'day'}
			onclick={onEnterDayPhase}
		>
			<Sun /> Day
		</Button>
		<Button
			size="lg"
			variant={phase === 'night' ? 'secondary' : 'outline'}
			aria-pressed={phase === 'night'}
			onclick={onEnterNightPhase}
		>
			<Moon /> Night
		</Button>
	</div>

	<TrackerBar
		label="Public Spending"
		value={trackers.publicSpending}
		target={trackers.publicSpendingTarget}
		tone="good"
		note="Good wins when this is full"
	/>
	<TrackerBar
		label="Corruption Fund"
		value={trackers.corruptionFund}
		target={trackers.corruptionFundTarget}
		tone="corrupt"
		note="Corrupt wins when this is full"
	/>

	{#if suspendedPlayers.length > 0 || eliminatedPlayers.length > 0}
		<ul class="space-y-1">
			{#each suspendedPlayers as pr (pr.participantId)}
				{@const years = playerStates[pr.participantId]?.jailYearsRemaining ?? 0}
				<li>{pr.participantName} is in jail, {years} year{years === 1 ? '' : 's'} left</li>
			{/each}
			{#each eliminatedPlayers as pr (pr.participantId)}
				<li class="text-corrupt">{pr.participantName} is out of the game</li>
			{/each}
		</ul>
	{/if}

	<div class="grid gap-2 sm:grid-cols-2">
		<Button variant="outline" onclick={onAnnounceKaban}>Announce Kaban</Button>
		<Button variant="outline" onclick={onSendAudit}>Send audit to COA</Button>
		<Button class="sm:col-span-2" onclick={openAdvanceYearConfirm}>
			Advance to Year {trackers.year + 1}
		</Button>
	</div>
</section>
