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
		if (playerCount < MIN_PLAYERS) return 'text-[color:var(--color-brand-gold-dark)]';
		if (playerCount > MAX_PLAYERS) return 'text-destructive';
		return 'text-emerald-600';
	});
</script>

<Card.Root class="shadow-card">
	<Card.Header>
		<Card.Title class="brand-display flex items-center gap-2 text-2xl">
			<Users class="text-brand-gold-dark h-5 w-5" />
			Game Lobby
		</Card.Title>
		<Card.Description class="italic">
			{#if isAdmin}
				Wait for players to join, then start the game when ready.
			{:else}
				Waiting for the moderator to start the game.
			{/if}
		</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<div class="space-y-2">
			<div class="flex items-center justify-between text-sm">
				<span class="brand-label text-muted-foreground text-xs">Players</span>
				<span class="brand-label text-foreground text-xs">
					{playerCount} / {MIN_PLAYERS}–{MAX_PLAYERS}
				</span>
			</div>
			<div class="bg-muted h-2 w-full overflow-hidden rounded-full">
				<div
					class={cn(
						'h-full transition-all duration-500',
						canStart
							? 'bg-emerald-600'
							: playerCount > MAX_PLAYERS
								? 'bg-destructive'
								: 'bg-[color:var(--color-brand-gold)]'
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
				<span class="italic">{statusMessage()}</span>
			</div>
		</div>

		<div class="bg-muted/40 border-border/60 rounded-lg border p-3">
			<h4 class="brand-label text-foreground mb-2 text-xs">Role Distribution</h4>
			<div class="text-muted-foreground grid grid-cols-2 gap-2 text-xs">
				<div class="flex justify-between">
					<span>Good Politicians</span>
					<span class="font-medium text-emerald-600">2</span>
				</div>
				<div class="flex justify-between">
					<span>Corrupt Politicians</span>
					<span class="font-medium text-[color:var(--color-brand-crimson)]">3</span>
				</div>
				<div class="flex justify-between">
					<span>Lawyer</span>
					<span class="font-medium text-emerald-600">1</span>
				</div>
				<div class="flex justify-between">
					<span>Ombudsperson</span>
					<span class="font-medium text-emerald-600">1</span>
				</div>
				<div class="flex justify-between">
					<span>COA</span>
					<span class="font-medium text-emerald-600">1</span>
				</div>
				<div class="flex justify-between">
					<span>Citizens</span>
					<span class="font-medium text-[color:var(--color-brand-indigo)]">{Math.max(0, playerCount - 8)}</span>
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
				class="brand-label w-full gap-2"
			>
				{#if isStarting}
					<Loader2 class="h-5 w-5 animate-spin" />
					Starting…
				{:else}
					<Play class="h-5 w-5" />
					Start Game
				{/if}
			</Button>
		{:else}
			<div class="text-muted-foreground flex items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-sm italic">
				<Loader2 class="h-4 w-4 animate-spin" />
				Waiting for moderator to start…
			</div>
		{/if}
	</Card.Content>
</Card.Root>
