<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore, MIN_PLAYERS, MAX_PLAYERS } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { cn } from '$lib/utils';
	import { dev } from '$app/environment';
	import Play from '@lucide/svelte/icons/play';
	import Users from '@lucide/svelte/icons/users';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import AlertCircle from '@lucide/svelte/icons/alert-circle';
	import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import UserMinus from '@lucide/svelte/icons/user-minus';

	interface Props {
		onStartGame: () => void;
	}

	let { onStartGame }: Props = $props();

	const playerCount = $derived(gameStore.playerCount);
	const playersNeeded = $derived(gameStore.playersNeeded);
	const canStart = $derived(gameStore.canStart);
	const isStarting = $derived(gameStore.isStarting);
	const isAdmin = $derived(roomStore.isAdmin);

	const progressPercentage = $derived(
		Math.min(100, (playerCount / MIN_PLAYERS) * 100)
	);

	const statusMessage = $derived(() => {
		if (playerCount < MIN_PLAYERS) {
			return `Need ${playersNeeded} more player${playersNeeded !== 1 ? 's' : ''} to start`;
		}
		if (playerCount > MAX_PLAYERS) {
			return `Too many players (max ${MAX_PLAYERS})`;
		}
		return 'Ready to start!';
	});

	const statusColor = $derived(() => {
		if (playerCount < MIN_PLAYERS) return 'text-amber-500';
		if (playerCount > MAX_PLAYERS) return 'text-destructive';
		return 'text-emerald-500';
	});
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2">
			<Users class="h-5 w-5" />
			Game Lobby
		</Card.Title>
		<Card.Description>
			{#if isAdmin}
				Wait for players to join, then start the game when ready.
			{:else}
				Waiting for the administrator to start the game.
			{/if}
		</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<div class="space-y-2">
			<div class="flex items-center justify-between text-sm">
				<span class="text-muted-foreground">Players</span>
				<span class="font-medium">
					{playerCount} / {MIN_PLAYERS}-{MAX_PLAYERS}
				</span>
			</div>
			<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
				<div
					class={cn(
						'h-full transition-all duration-500',
						canStart ? 'bg-emerald-500' : playerCount > MAX_PLAYERS ? 'bg-destructive' : 'bg-amber-500'
					)}
					style="width: {progressPercentage}%"
				></div>
			</div>
			<div class="flex items-center gap-2 text-sm {statusColor()}">
				{#if canStart}
					<CheckCircle2 class="h-4 w-4" />
				{:else}
					<AlertCircle class="h-4 w-4" />
				{/if}
				<span>{statusMessage()}</span>
			</div>
		</div>

		<div class="rounded-lg border bg-muted/30 p-3">
			<h4 class="mb-2 text-sm font-medium">Role Distribution</h4>
			<div class="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
				<div class="flex justify-between">
					<span>Good Politicians</span>
					<span class="font-medium text-emerald-500">2</span>
				</div>
				<div class="flex justify-between">
					<span>Corrupt Politicians</span>
					<span class="font-medium text-red-500">3</span>
				</div>
				<div class="flex justify-between">
					<span>Lawyer</span>
					<span class="font-medium text-emerald-500">1</span>
				</div>
				<div class="flex justify-between">
					<span>Ombudsperson</span>
					<span class="font-medium text-emerald-500">1</span>
				</div>
				<div class="flex justify-between">
					<span>COA</span>
					<span class="font-medium text-emerald-500">1</span>
				</div>
				<div class="flex justify-between">
					<span>Citizens</span>
					<span class="font-medium text-blue-500">{Math.max(0, playerCount - 8)}</span>
				</div>
			</div>
		</div>

		{#if dev && isAdmin}
			<div class="flex gap-2">
				<Button
					variant="outline"
					size="sm"
					class="flex-1 gap-1 border-dashed text-xs"
					onclick={() => roomStore.populateFakePlayers(MIN_PLAYERS)}
				>
					<UserPlus class="h-3 w-3" />
					Fill {MIN_PLAYERS} Players
				</Button>
				<Button
					variant="outline"
					size="sm"
					class="flex-1 gap-1 border-dashed text-xs"
					onclick={() => roomStore.clearFakePlayers()}
				>
					<UserMinus class="h-3 w-3" />
					Clear Fake
				</Button>
			</div>
		{/if}

		{#if isAdmin}
			<Button
				onclick={onStartGame}
				disabled={!canStart || isStarting}
				size="lg"
				class="w-full gap-2"
			>
				{#if isStarting}
					<Loader2 class="h-5 w-5 animate-spin" />
					Starting Game...
				{:else}
					<Play class="h-5 w-5" />
					Start Game
				{/if}
			</Button>
		{:else}
			<div class="flex items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
				<Loader2 class="h-4 w-4 animate-spin" />
				Waiting for admin to start...
			</div>
		{/if}
	</Card.Content>
</Card.Root>
