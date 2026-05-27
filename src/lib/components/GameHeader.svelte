<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { wsClient as peerService } from '$lib/services/ws-client.svelte';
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

<header class="bg-background/95 supports-backdrop-filter:bg-background/60 sticky top-0 z-10 border-b backdrop-blur">
	<div class="container mx-auto flex min-h-12 items-center justify-between gap-1.5 px-2 py-1.5 sm:min-h-14 sm:gap-2 sm:px-4 sm:py-2">
		<div class="flex min-w-0 items-center gap-1 sm:gap-2">
			<Button variant="ghost" size="icon" class="h-8 w-8 shrink-0 sm:h-10 sm:w-10" href="/" onclick={onLeaveRoom}>
				<ArrowLeft class="h-4 w-4 sm:h-5 sm:w-5" />
			</Button>
			<div class="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 sm:gap-x-1.5 sm:gap-y-1">
				<span class="brand-label font-mono text-[0.7rem] tracking-[0.12em] text-foreground sm:text-sm sm:tracking-[0.18em]">{code}</span>
				{#if roomStore.isAdmin}
					<span class="brand-label inline-flex items-center gap-0.5 rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/12 px-1.5 py-0.5 text-[0.55rem] text-[color:var(--color-brand-gold-dark)] sm:gap-1 sm:px-2 sm:text-[0.65rem]">
						<Crown class="h-2.5 w-2.5 sm:h-3 sm:w-3" />
						<span class="hidden sm:inline">Moderator</span>
						<span class="sm:hidden">Mod</span>
					</span>
				{/if}
				{#if gameStore.presidentName}
					<span class="brand-label inline-flex max-w-[5rem] items-center gap-0.5 truncate rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/12 px-1.5 py-0.5 text-[0.55rem] text-[color:var(--color-brand-gold-dark)] sm:max-w-40 sm:gap-1 sm:px-2 sm:text-[0.65rem]">
						<Star class="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
						<span class="truncate">{gameStore.presidentName}</span>
					</span>
				{/if}
				{#if gameStore.trackers.year > 0 && gameStore.phase !== 'lobby'}
					<span class="brand-label rounded-full border border-[color:var(--color-brand-indigo)]/40 bg-[color:var(--color-brand-indigo)]/10 px-1.5 py-0.5 text-[0.55rem] text-[color:var(--color-brand-indigo)] sm:px-2 sm:text-[0.65rem]">
						<span class="sm:hidden">Y{gameStore.trackers.year}</span>
						<span class="hidden sm:inline">Year {gameStore.trackers.year}</span>
					</span>
				{/if}
				<ConnectionStatus
					compact
					status={roomStore.connectionStatus}
					connectedPeers={peerService.connectedPeersCount}
				/>
			</div>
		</div>
		<div class="flex shrink-0 items-center gap-1 sm:gap-2">
			{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
				<Button variant="outline" size="icon" class="brand-label h-8 w-8 sm:h-8 sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5" onclick={onViewRole}>
					<Eye class="h-4 w-4" />
					<span class="hidden sm:inline">View Role</span>
				</Button>
			{/if}
			{#if isCoa && gameStore.coaInbox.length > 0}
				<Button
					variant="outline"
					size="icon"
					class="brand-label h-8 w-8 border-[color:var(--color-brand-indigo)]/40 text-[color:var(--color-brand-indigo)] sm:h-8 sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5"
					onclick={onOpenCoaInbox}
				>
					<FileText class="h-4 w-4" />
					<span class="hidden sm:inline">Inbox ({gameStore.coaInbox.length})</span>
				</Button>
			{/if}
			<Button variant="outline" size="icon" class="brand-label h-8 w-8 sm:h-8 sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5" onclick={onLeaveRoom}>
				<LogOut class="h-4 w-4" />
				<span class="hidden sm:inline">Leave</span>
			</Button>
		</div>
	</div>
</header>
