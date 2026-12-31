<script lang="ts">
	import type { Participant, RoleType } from '$lib/types/game';
	import { MAX_PLAYERS, MIN_PLAYERS } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import GameLobby from '$lib/components/GameLobby.svelte';
	import RoomCodeDisplay from '$lib/components/RoomCodeDisplay.svelte';
	import UserX from '@lucide/svelte/icons/user-x';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
	import PlayerPlate from './PlayerPlate.svelte';

	interface Props {
		code: string;
		onStart: (roles?: Array<{ participantId: string; roleType: RoleType }>) => void;
		onTransfer: (participantId: string) => void;
	}

	let { code, onStart, onTransfer }: Props = $props();

	const byArrival = (a: Participant, b: Participant) => a.joinedAt - b.joinedAt;
	const players = $derived(
		roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator).toSorted(byArrival)
	);
	const others = $derived(roomStore.participants.filter((p) => p.isAdmin || p.isSpectator));
	const emptySeats = $derived(
		Math.max(0, Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players.length)) - players.length)
	);
	const localId = $derived(roomStore.localParticipant?.id);
</script>

<div class="lobby">
	<div class="start">
		<RoomCodeDisplay {code} showQr={roomStore.isAdmin} />
		<GameLobby onStartGame={onStart} />
	</div>

	<section>
		<h2>The table</h2>
		<ul class="seats">
			{#each players as player (player.id)}
				<li>
					<PlayerPlate
						name={player.id === localId ? `${player.name} (you)` : player.name}
						state={player.online === false ? 'offline' : 'active'}
						note={player.online === false ? 'Reconnecting…' : undefined}
					>
						{#if roomStore.isAdmin}
							<button
								type="button"
								class="tool"
								aria-label="Make {player.name} the moderator"
								title="Make moderator"
								onclick={() => onTransfer(player.id)}><ArrowRightLeft class="size-4" /></button
							>
							<button
								type="button"
								class="tool"
								aria-label="Remove {player.name}"
								title="Remove from room"
								onclick={() => roomStore.kickParticipant(player.id)}
								><UserX class="size-4" /></button
							>
						{/if}
					</PlayerPlate>
				</li>
			{/each}
			{#each { length: emptySeats }, i (i)}<li class="empty">Open seat</li>{/each}
		</ul>
		<ul class="others">
			{#each others as person (person.id)}
				<li>
					{person.isAdmin ? 'Moderator' : 'TV'}: <b>{person.name}</b>
					{#if person.id === localId}(you){/if}
					{#if roomStore.isAdmin && person.isSpectator}
						<button
							type="button"
							class="tool"
							aria-label="Remove {person.name}"
							title="Remove from room"
							onclick={() => roomStore.kickParticipant(person.id)}><UserX class="size-4" /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
</div>

<style>
	.lobby {
		display: grid;
		grid-template-columns: minmax(0, 31rem) minmax(0, 1fr);
		align-items: start;
		gap: 1.5rem clamp(1.5rem, 4vw, 3.5rem);
		width: min(100%, 78rem);
		margin-inline: auto;
	}

	.start {
		display: grid;
		gap: 1rem;
	}

	h2 {
		margin-bottom: 0.75rem;
		font-size: 2.25rem;
		font-weight: 900;
		text-transform: uppercase;
	}

	.seats {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
		gap: 0.5rem;
	}

	.empty {
		display: grid;
		align-items: center;
		min-height: 3.25rem;
		padding-left: 1rem;
		border: 1px dashed rgb(233 226 211 / 0.32);
		border-radius: 0.3rem;
		color: rgb(233 226 211 / 0.7);
	}

	.tool {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 0.3rem;
	}

	@media (hover: hover) and (pointer: fine) {
		.tool:hover {
			background: rgb(233 226 211 / 0.14);
		}
	}

	.others {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		margin-top: 1rem;
	}

	.others li {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.75rem;
	}

	@media (max-width: 860px) {
		.lobby {
			grid-template-columns: minmax(0, 1fr);
		}

		.seats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
