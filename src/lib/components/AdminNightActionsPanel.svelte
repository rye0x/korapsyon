<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { BALANCE } from '$lib/types/game';
	import { onDestroy } from 'svelte';

	interface Props {
		onAutoJail: (targetId: string) => void;
		onTokhang: (targetId: string) => void;
		onSuhol: () => void;
		onNakaw: (confirmed: boolean) => void;
	}

	let { onAutoJail, onTokhang, onSuhol, onNakaw }: Props = $props();

	let autoJailTarget = $state('');
	let tokhangTarget = $state('');
	let showTokhangConfirm = $state(false);
	let pendingTokhangTarget = $state('');
	let showNakawConfirm = $state(false);
	let tokhangLocked = $state(true);
	let nakawLocked = $state(true);
	let tokhangLockTimer: ReturnType<typeof setTimeout> | null = null;
	let nakawLockTimer: ReturnType<typeof setTimeout> | null = null;

	onDestroy(() => {
		if (tokhangLockTimer) clearTimeout(tokhangLockTimer);
		if (nakawLockTimer) clearTimeout(nakawLockTimer);
	});

	const activePlayers = $derived(
		gameStore.playerRoles.filter((pr) => gameStore.playerStates[pr.participantId]?.status === 'active')
	);

	const freeCorruptCount = $derived(gameStore.freeCorruptCount);
	const nakawAmount = $derived(Math.min(freeCorruptCount, gameStore.trackers.kabanNgBayan));
	const pendingTokhangName = $derived(
		activePlayers.find((pr) => pr.participantId === pendingTokhangTarget)?.participantName ?? 'this player'
	);

	function handleAutoJail() {
		if (!autoJailTarget) return;
		onAutoJail(autoJailTarget);
		autoJailTarget = '';
	}

	function handleTokhangRequest() {
		if (!tokhangTarget) return;
		pendingTokhangTarget = tokhangTarget;
		showTokhangConfirm = true;
		tokhangLocked = true;
		if (tokhangLockTimer) clearTimeout(tokhangLockTimer);
		tokhangLockTimer = setTimeout(() => { tokhangLocked = false; }, 1000);
	}

	function handleTokhangConfirm() {
		showTokhangConfirm = false;
		tokhangLocked = true;
		onTokhang(pendingTokhangTarget);
		pendingTokhangTarget = '';
		tokhangTarget = '';
	}

	function openNakawConfirm() {
		showNakawConfirm = true;
		nakawLocked = true;
		if (nakawLockTimer) clearTimeout(nakawLockTimer);
		nakawLockTimer = setTimeout(() => { nakawLocked = false; }, 1000);
	}
</script>

<!-- Tokhang Confirm -->
<AlertDialog.Root bind:open={showTokhangConfirm}>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Confirm Tokhang</AlertDialog.Title>
				<AlertDialog.Description>
					Permanently eliminate <strong>{pendingTokhangName}</strong>? This costs {gameStore.hitmanCost} from the Corruption Fund and cannot be undone within this session.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel onclick={() => { showTokhangConfirm = false; }}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action variant="destructive" disabled={tokhangLocked} onclick={handleTokhangConfirm}>
					Execute Tokhang
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>

<!-- Nakaw Confirm -->
<AlertDialog.Root bind:open={showNakawConfirm}>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Nakaw: steal from the Kaban?</AlertDialog.Title>
				<AlertDialog.Description>
					The {freeCorruptCount} free Corrupt Politicians would steal <strong>{nakawAmount}</strong> from the Kaban ng Bayan ({gameStore.trackers.kabanNgBayan} available). Confirm or skip this night's Nakaw.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<Button variant="ghost" onclick={() => { showNakawConfirm = false; }}>
					Cancel
				</Button>
				<AlertDialog.Cancel onclick={() => { showNakawConfirm = false; onNakaw(false); }}>
					No steal
				</AlertDialog.Cancel>
				<AlertDialog.Action disabled={nakawLocked} onclick={() => { showNakawConfirm = false; onNakaw(true); }}>
					Steal {nakawAmount}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>

{#snippet target(id: string, label: string, get: () => string, set: (value: string) => void)}
	<select {id} aria-label={label} class="field min-w-0 flex-1" bind:value={get, set}>
		<option value="">Choose a player</option>
		{#each activePlayers as pr (pr.participantId)}
			<option value={pr.participantId}>{pr.participantName}</option>
		{/each}
	</select>
{/snippet}

<section class="panel p-4 sm:p-5">
	<h2 class="text-2xl">Special actions</h2>

	<div class="divide-border divide-y">
		<div class="flex items-center justify-between gap-4 py-4">
			<div>
				<h3 class="text-lg">Nakaw</h3>
				<p class="text-muted-foreground text-sm">
					Steals {nakawAmount} from the Kaban, 1 for each free Corrupt Politician.
				</p>
			</div>
			<Button variant="outline" class="shrink-0" disabled={freeCorruptCount === 0} onclick={openNakawConfirm}>
				Resolve
			</Button>
		</div>

		<div class="flex items-center justify-between gap-4 py-4">
			<div>
				<h3 class="text-lg">Suhol</h3>
				<p class="text-muted-foreground text-sm">
					{gameStore.coaSilencedThisYear
						? 'The COA is already silenced this year.'
						: `Silences the COA this year. Costs ${BALANCE.SILENCE_COA_COST} from the Corruption Fund.`}
				</p>
			</div>
			<Button
				variant="outline"
				class="shrink-0"
				disabled={gameStore.trackers.corruptionFund < BALANCE.SILENCE_COA_COST ||
					gameStore.coaSilencedThisYear}
				onclick={onSuhol}
			>
				Silence
			</Button>
		</div>

		<div class="py-4">
			<h3 class="text-lg">Tokhang</h3>
			<p class="text-muted-foreground text-sm">
				Removes a player for good. Costs {gameStore.hitmanCost} from the Corruption Fund.
			</p>
			<div class="mt-2 flex gap-2">
				{@render target('tokhang-target', 'Tokhang target', () => tokhangTarget, (v) => (tokhangTarget = v))}
				<Button
					variant="destructive"
					disabled={!tokhangTarget || gameStore.trackers.corruptionFund < gameStore.hitmanCost}
					onclick={handleTokhangRequest}
				>
					Eliminate
				</Button>
			</div>
		</div>

		<div class="pt-4">
			<h3 class="text-lg">Auto Jail</h3>
			<p class="text-muted-foreground text-sm">
				Jails a player without a vote. Costs {gameStore.autoJailCost} from Public Spending.
			</p>
			<div class="mt-2 flex gap-2">
				{@render target('jail-target', 'Auto Jail target', () => autoJailTarget, (v) => (autoJailTarget = v))}
				<Button
					variant="outline"
					disabled={!autoJailTarget || gameStore.trackers.publicSpending < gameStore.autoJailCost}
					onclick={handleAutoJail}
				>
					Jail
				</Button>
			</div>
		</div>
	</div>
</section>
