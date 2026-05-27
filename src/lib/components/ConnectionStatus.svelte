<script lang="ts">
	import type { ConnectionStatus } from '$lib/services/ws-client.svelte';
	import { cn } from '$lib/utils';
	import Wifi from '@lucide/svelte/icons/wifi';
	import WifiOff from '@lucide/svelte/icons/wifi-off';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	interface Props {
		status: ConnectionStatus;
		connectedPeers?: number;
		class?: string;
		compact?: boolean;
	}

	let { status, connectedPeers = 0, class: className, compact = false }: Props = $props();

	const statusConfig = $derived({
		disconnected: {
			label: 'Offline',
			color: 'text-muted-foreground',
			bgColor: 'bg-muted'
		},
		connecting: {
			label: 'Connecting…',
			color: 'text-[color:var(--color-brand-gold-dark)]',
			bgColor: 'bg-[color:var(--color-brand-gold)]/12'
		},
		connected: {
			label: connectedPeers > 0 ? `Live · ${connectedPeers}` : 'Live',
			color: 'text-emerald-700',
			bgColor: 'bg-emerald-700/12'
		},
		error: {
			label: 'Connection Error',
			color: 'text-destructive',
			bgColor: 'bg-destructive/10'
		}
	}[status]);
</script>

<div
	class={cn(
		'brand-label flex items-center rounded-full text-[0.6rem]',
		compact
			? 'gap-1 px-1.5 py-0.5 sm:gap-2 sm:px-3 sm:py-1 sm:text-[0.65rem]'
			: 'gap-2 px-3 py-1 text-[0.65rem]',
		statusConfig.bgColor,
		statusConfig.color,
		className
	)}
>
	{#if status === 'connecting'}
		<Loader2 class="h-3 w-3 animate-spin" />
	{:else if status === 'connected'}
		<Wifi class="h-3 w-3" />
	{:else}
		<WifiOff class="h-3 w-3" />
	{/if}
	<span class={compact ? 'hidden sm:inline' : ''}>{statusConfig.label}</span>
	{#if compact && status === 'connected' && connectedPeers > 0}
		<span class="sm:hidden">{connectedPeers}</span>
	{/if}
</div>
