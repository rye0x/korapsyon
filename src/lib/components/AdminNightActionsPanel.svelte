<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { BALANCE } from '$lib/types/game';
	import { onDestroy } from 'svelte';
	import Moon from '@lucide/svelte/icons/moon';
	import Shield from '@lucide/svelte/icons/shield';
	import UserX from '@lucide/svelte/icons/user-x';
	import Wallet from '@lucide/svelte/icons/wallet';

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
				<AlertDialog.Action class="bg-brand-crimson hover:bg-brand-crimson" disabled={tokhangLocked} onclick={handleTokhangConfirm}>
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
				<AlertDialog.Title>Nakaw — Steal from Kaban</AlertDialog.Title>
				<AlertDialog.Description>
					{freeCorruptCount} free Corrupt Politician(s) would steal <strong>{nakawAmount}</strong> from the Kaban ng Bayan ({gameStore.trackers.kabanNgBayan} available). Confirm or skip this night's Nakaw.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<Button variant="ghost" onclick={() => { showNakawConfirm = false; }}>
					Cancel
				</Button>
				<AlertDialog.Cancel onclick={() => { showNakawConfirm = false; onNakaw(false); }}>
					Skip (No Steal)
				</AlertDialog.Cancel>
				<AlertDialog.Action class="bg-brand-indigo hover:bg-brand-indigo" disabled={nakawLocked} onclick={() => { showNakawConfirm = false; onNakaw(true); }}>
					Confirm Nakaw
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>

<div class="rounded-lg border p-4 space-y-4">
	<h4 class="font-medium flex items-center gap-2">
		<Moon class="h-4 w-4 text-brand-indigo" />
		Night Actions
	</h4>

	<!-- Nakaw -->
	<div class="space-y-1.5">
		<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nakaw — Steal from Kaban</p>
		<p class="text-xs text-muted-foreground">
			{freeCorruptCount} free Corrupt. Would steal {nakawAmount} from Kaban ({gameStore.trackers.kabanNgBayan} available).
		</p>
		<Button
			variant="outline" size="sm"
			class="w-full gap-1.5 text-brand-indigo border-brand-indigo/30"
			disabled={freeCorruptCount === 0}
			onclick={openNakawConfirm}
		>
			<Wallet class="h-4 w-4" />
			Execute / Skip Nakaw
		</Button>
	</div>

	<!-- Auto Jail -->
	<div class="space-y-1.5">
		<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Auto Jail — Good Politician</p>
		<p class="text-xs text-muted-foreground">Costs {gameStore.autoJailCost} from Public Spending ({gameStore.trackers.publicSpending} available)</p>
		<div class="flex gap-2">
			<select bind:value={autoJailTarget} class="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm">
				<option value="">— Select target —</option>
				{#each activePlayers as pr (pr.participantId)}
					<option value={pr.participantId}>{pr.participantName}</option>
				{/each}
			</select>
			<Button
				variant="outline" size="sm"
				class="gap-1.5 text-brand-gold-dark border-brand-gold/30 shrink-0"
				disabled={!autoJailTarget || gameStore.trackers.publicSpending < gameStore.autoJailCost}
				onclick={handleAutoJail}
			>
				<Shield class="h-4 w-4" />
				Execute
			</Button>
		</div>
	</div>

	<!-- Tokhang -->
	<div class="space-y-1.5">
		<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tokhang — Corrupt Politician</p>
		<p class="text-xs text-muted-foreground">Costs {gameStore.hitmanCost} from Corruption Fund ({gameStore.trackers.corruptionFund} available)</p>
		<div class="flex gap-2">
			<select bind:value={tokhangTarget} class="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm">
				<option value="">— Select target —</option>
				{#each activePlayers as pr (pr.participantId)}
					<option value={pr.participantId}>{pr.participantName}</option>
				{/each}
			</select>
			<Button
				variant="outline" size="sm"
				class="gap-1.5 text-brand-crimson border-brand-crimson/30 shrink-0"
				disabled={!tokhangTarget || gameStore.trackers.corruptionFund < gameStore.hitmanCost}
				onclick={handleTokhangRequest}
			>
				<UserX class="h-4 w-4" />
				Execute
			</Button>
		</div>
	</div>

	<!-- Suhol -->
	<div class="space-y-1.5">
		<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Suhol — Corrupt Politician</p>
		<p class="text-xs text-muted-foreground">Costs {BALANCE.SILENCE_COA_COST} from Corruption Fund. Silences COA this round.</p>
		<Button
			variant="outline" size="sm"
			class="w-full gap-1.5 text-brand-crimson border-brand-crimson/30"
			disabled={gameStore.trackers.corruptionFund < BALANCE.SILENCE_COA_COST || gameStore.coaSilencedThisYear}
			onclick={onSuhol}
		>
			{gameStore.coaSilencedThisYear ? 'COA already silenced this year' : `Suhol COA (costs ${BALANCE.SILENCE_COA_COST})`}
		</Button>
	</div>
</div>
