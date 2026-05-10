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

<header class="bg-background/95 supports-backdrop-filter:bg-background/60 sticky top-0 z-10 border-b backdrop-blur">
	<div class="container mx-auto flex h-auto min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2">
		<div class="flex min-w-0 items-center gap-2">
			<Button variant="ghost" size="icon" class="shrink-0" href="/" onclick={onLeaveRoom}>
				<ArrowLeft class="h-5 w-5" />
			</Button>
			<div class="flex min-w-0 flex-wrap items-center gap-1.5">
				<span class="brand-label font-mono text-sm tracking-[0.18em] text-foreground">{code}</span>
				{#if roomStore.isAdmin}
					<span class="brand-label inline-flex items-center gap-1 rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/12 px-2 py-0.5 text-[0.65rem] text-[color:var(--color-brand-gold-dark)]">
						<Crown class="h-3 w-3" />
						Moderator
					</span>
				{/if}
				{#if gameStore.presidentName}
					<span class="brand-label inline-flex max-w-40 items-center gap-1 truncate rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/12 px-2 py-0.5 text-[0.65rem] text-[color:var(--color-brand-gold-dark)]">
						<Star class="h-3 w-3 shrink-0" />
						<span class="truncate">Pres · {gameStore.presidentName}</span>
					</span>
				{/if}
				{#if gameStore.trackers.year > 0 && gameStore.phase !== 'lobby'}
					<span class="brand-label rounded-full border border-[color:var(--color-brand-indigo)]/40 bg-[color:var(--color-brand-indigo)]/10 px-2 py-0.5 text-[0.65rem] text-[color:var(--color-brand-indigo)]">
						Year {gameStore.trackers.year}
					</span>
				{/if}
				<ConnectionStatus
					status={roomStore.connectionStatus}
					connectedPeers={peerService.connectedPeersCount}
				/>
			</div>
		</div>
		<div class="flex shrink-0 items-center gap-2">
			{#if gameStore.phase !== 'lobby' && gameStore.localRole && !roomStore.isAdmin}
				<Button variant="outline" size="sm" class="brand-label gap-1.5" onclick={onViewRole}>
					<Eye class="h-4 w-4" />
					<span class="hidden sm:inline">View Role</span>
				</Button>
			{/if}
			{#if isCoa && gameStore.coaInbox.length > 0}
				<Button
					variant="outline"
					size="sm"
					class="brand-label gap-1.5 border-[color:var(--color-brand-indigo)]/40 text-[color:var(--color-brand-indigo)]"
					onclick={onOpenCoaInbox}
				>
					<FileText class="h-4 w-4" />
					<span class="hidden sm:inline">Inbox ({gameStore.coaInbox.length})</span>
				</Button>
			{/if}
			<Button variant="outline" size="sm" class="brand-label gap-1.5" onclick={onLeaveRoom}>
				<LogOut class="h-4 w-4" />
				<span class="hidden sm:inline">Leave</span>
			</Button>
		</div>
	</div>
</header>
