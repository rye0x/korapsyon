<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import { BALANCE } from '$lib/types/game';
	import Moon from '@lucide/svelte/icons/moon';
	import Shield from '@lucide/svelte/icons/shield';
	import UserX from '@lucide/svelte/icons/user-x';

	interface Props {
		onAutoJail: (targetId: string) => void;
		onTokhang: (targetId: string) => void;
		onSuhol: () => void;
	}

	let { onAutoJail, onTokhang, onSuhol }: Props = $props();

	let autoJailTarget = $state('');
	let tokhangTarget = $state('');

	const activePlayers = $derived(
		gameStore.playerRoles.filter((pr) => gameStore.playerStates[pr.participantId]?.status === 'active')
	);

	function handleAutoJail() {
		if (!autoJailTarget) return;
		onAutoJail(autoJailTarget);
		autoJailTarget = '';
	}

	function handleTokhang() {
		if (!tokhangTarget) return;
		onTokhang(tokhangTarget);
		tokhangTarget = '';
	}
</script>

<div class="rounded-lg border p-4 space-y-4">
	<h4 class="font-medium flex items-center gap-2">
		<Moon class="h-4 w-4 text-indigo-400" />
		Night Actions
	</h4>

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
				class="gap-1.5 text-amber-600 border-amber-500/30 shrink-0"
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
				class="gap-1.5 text-red-600 border-red-500/30 shrink-0"
				disabled={!tokhangTarget || gameStore.trackers.corruptionFund < gameStore.hitmanCost}
				onclick={handleTokhang}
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
			class="w-full gap-1.5 text-orange-600 border-orange-500/30"
			disabled={gameStore.trackers.corruptionFund < BALANCE.SILENCE_COA_COST || gameStore.coaSilencedThisYear}
			onclick={onSuhol}
		>
			{gameStore.coaSilencedThisYear ? 'COA already silenced this year' : `Suhol COA (costs ${BALANCE.SILENCE_COA_COST})`}
		</Button>
	</div>
</div>
