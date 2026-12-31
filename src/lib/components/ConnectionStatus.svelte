<script lang="ts">
	import type { ConnectionStatus } from '$lib/services/ws-client.svelte';

	interface Props {
		status: ConnectionStatus;
	}

	let { status }: Props = $props();

	/** A healthy connection needs no message. */
	const LABEL: Partial<Record<ConnectionStatus, string>> = {
		connecting: 'Connecting…',
		disconnected: 'Offline',
		error: 'Connection lost'
	};
</script>

<span role="status" class="text-corrupt text-sm font-bold empty:hidden">{LABEL[status] ?? ''}</span>
