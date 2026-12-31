<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import ConnectionStatus from '$lib/components/ConnectionStatus.svelte';
	import LogOut from '@lucide/svelte/icons/log-out';

	interface Props {
		code: string | undefined;
		onLeaveRoom: () => void;
	}

	let { code, onLeaveRoom }: Props = $props();

	const isInGame = $derived(gameStore.phase !== 'lobby');
</script>

<!-- One thin line: where you are, and the way out, far from the thumb. -->
<header>
	<p class="where">
		<b>{code}</b>
		<span>
			{#if !isInGame}{roomStore.isAdmin ? 'You are the moderator' : 'Lobby'}
			{:else if !roomStore.isAdmin}Year {gameStore.trackers.year}{['day', 'night'].includes(
					gameStore.phase
				)
					? `, ${gameStore.phase}`
					: ''}{/if}
		</span>
		<ConnectionStatus status={roomStore.connectionStatus} />
	</p>
	<button type="button" aria-label="Leave room" title="Leave room" onclick={onLeaveRoom}>
		<LogOut class="size-5" />
	</button>
</header>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.where {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		min-width: 0;
	}

	b {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 800;
		letter-spacing: 0.06em;
	}

	button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin-right: -0.5rem;
		border-radius: 0.3rem;
	}

	@media (hover: hover) and (pointer: fine) {
		button:hover {
			background: rgb(233 226 211 / 0.14);
		}
	}
</style>
