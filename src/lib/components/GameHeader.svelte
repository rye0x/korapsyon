<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import ConnectionStatus from '$lib/components/ConnectionStatus.svelte';
	import LogOut from '@lucide/svelte/icons/log-out';

	interface Props {
		code: string | undefined;
		isCoa: boolean;
		onLeaveRoom: () => void;
		onViewRole: () => void;
		onOpenCoaInbox: () => void;
	}

	let { code, isCoa, onLeaveRoom, onViewRole, onOpenCoaInbox }: Props = $props();
</script>

<header class="bg-background border-outline sticky top-0 z-10 border-b-2 pt-[env(safe-area-inset-top)]">
	<div
		class="mx-auto flex min-h-15 max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 sm:px-5"
	>
		<div class="min-w-0">
			<div class="flex items-center gap-2">
				<span class="figure text-xl tracking-wide">{code}</span>
				<ConnectionStatus status={roomStore.connectionStatus} />
			</div>
			<p class="truncate text-sm">
				{#if gameStore.phase !== 'lobby' && gameStore.trackers.year > 0}Year {gameStore.trackers.year}{#if gameStore.presidentName},
						President {gameStore.presidentName}{/if}{:else if roomStore.isAdmin}You are the moderator{:else}Lobby{/if}
			</p>
		</div>
		<div class="ms-auto flex items-center gap-2">
			{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
				<Button onclick={onViewRole}>My card</Button>
			{/if}
			{#if isCoa && gameStore.coaInbox.length > 0}
				<Button variant="outline" onclick={onOpenCoaInbox}>
					Audits ({gameStore.coaInbox.length})
				</Button>
			{/if}
			<Button variant="ghost" size="icon" aria-label="Leave room" title="Leave room" onclick={onLeaveRoom}>
				<LogOut />
			</Button>
		</div>
	</div>
</header>
