<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { peerService } from '$lib/services/peer.svelte';
	import { Button } from '$lib/components/ui/button';
	import ConnectionStatus from '$lib/components/ConnectionStatus.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Crown from '@lucide/svelte/icons/crown';
	import Star from '@lucide/svelte/icons/star';
	import Eye from '@lucide/svelte/icons/eye';
	import FileText from '@lucide/svelte/icons/file-text';

	interface Props {
		code: string | undefined;
		isCoa: boolean;
		onLeaveRoom: () => void;
		onViewRole: () => void;
		onOpenCoaInbox: () => void;
	}

	let { code, isCoa, onLeaveRoom, onViewRole, onOpenCoaInbox }: Props = $props();
</script>

<header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
	<div class="container mx-auto flex h-auto min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2">
		<div class="flex items-center gap-2 min-w-0">
			<Button variant="ghost" size="icon" class="shrink-0" href="/" onclick={onLeaveRoom}>
				<ArrowLeft class="h-5 w-5" />
			</Button>
			<div class="flex flex-wrap items-center gap-1.5 min-w-0">
				<span class="font-mono text-sm font-bold">{code}</span>
				{#if roomStore.isAdmin}
					<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
						<Crown class="h-3 w-3" />
						Admin
					</span>
				{/if}
				{#if gameStore.presidentName}
					<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600 truncate max-w-40">
						<Star class="h-3 w-3 shrink-0" />
						<span class="truncate">Pres: {gameStore.presidentName}</span>
					</span>
				{/if}
				{#if gameStore.trackers.year > 0 && gameStore.phase !== 'lobby'}
					<span class="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500">
						Year {gameStore.trackers.year}
					</span>
				{/if}
				<ConnectionStatus
					status={roomStore.connectionStatus}
					connectedPeers={peerService.connectedPeersCount}
				/>
			</div>
		</div>
		<div class="flex items-center gap-2 shrink-0">
			{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
				<Button variant="outline" size="sm" class="gap-1.5" onclick={onViewRole}>
					<Eye class="h-4 w-4" />
					<span class="hidden sm:inline">View Role</span>
				</Button>
			{/if}
			{#if isCoa && gameStore.coaInbox.length > 0}
				<Button variant="outline" size="sm" class="gap-1.5 text-blue-500 border-blue-500/30" onclick={onOpenCoaInbox}>
					<FileText class="h-4 w-4" />
					<span class="hidden sm:inline">Inbox ({gameStore.coaInbox.length})</span>
				</Button>
			{/if}
			<Button variant="outline" size="sm" class="gap-1.5" onclick={onLeaveRoom}>
				<LogOut class="h-4 w-4" />
				<span class="hidden sm:inline">Leave</span>
			</Button>
		</div>
	</div>
</header>
