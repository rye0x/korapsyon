<script lang="ts">
	import type { PlayerRole } from '$lib/types/game';
	import { cardLayers, cardTheme } from '$lib/tcg';
	import { playHover } from '$lib/sounds';

	interface Props {
		players: PlayerRole[];
		/** Ids of the chosen players. */
		chosen: string[];
		/** How many may be chosen. With one, choosing another replaces it. */
		max?: number;
		/** Why a player cannot be chosen, or null when they can. */
		blocked?: (id: string) => string | null;
		label: string;
	}

	let { players, chosen = $bindable(), max = 1, blocked = () => null, label }: Props = $props();

	// A chosen player can be jailed, or leave, from another view before the choice is confirmed.
	$effect(() => {
		const valid = chosen.filter(
			(id) => players.some((p) => p.participantId === id) && blocked(id) === null
		);
		if (valid.length !== chosen.length) chosen = valid;
	});

	function toggle(id: string): void {
		playHover();
		if (chosen.includes(id)) chosen = chosen.filter((other) => other !== id);
		else if (max === 1) chosen = [id];
		else if (chosen.length < max) chosen = [...chosen, id];
	}
</script>

<div class="picker" role="group" aria-label={label}>
	{#each players as { participantId, participantName, role } (participantId)}
		{@const isChosen = chosen.includes(participantId)}
		{@const reason = blocked(participantId)}
		<button
			type="button"
			class="tile {cardTheme(role.type)}"
			aria-pressed={isChosen}
			disabled={reason !== null || (max > 1 && !isChosen && chosen.length >= max)}
			onclick={() => toggle(participantId)}
		>
			<img src={cardLayers(role.type).figure} alt="" />
			<span class="name">{participantName}</span>
			{#if reason}<span class="reason">{reason}</span>{/if}
		</button>
	{/each}
</div>

<style>
	.picker {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
		gap: 0.5rem;
	}

	.tile {
		--tone: #2f62a8;
		position: relative;
		display: grid;
		align-content: end;
		height: 6.25rem;
		overflow: hidden;
		border-radius: 0.3rem;
		background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 70%, #0b1015), #0b1015);
		text-align: start;
		transition:
			transform 160ms var(--ease-out-strong),
			box-shadow 120ms ease,
			opacity 120ms ease;
	}

	.corrupt {
		--tone: #b3181f;
	}

	img {
		position: absolute;
		inset: 0.35rem 0 1.1rem;
		width: 100%;
		height: calc(100% - 1.45rem);
		object-fit: contain;
		object-position: 50% 100%;
	}

	.name,
	.reason {
		position: relative;
		padding: 0.25rem 0.5rem;
		overflow: hidden;
		background: rgb(8 11 14 / 0.88);
		font-family: var(--font-display);
		font-size: 1.0625rem;
		font-weight: 800;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.reason {
		padding-top: 0;
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.tile[aria-pressed='true'] {
		box-shadow:
			0 0 0 3px var(--bone),
			0 8px 20px rgb(0 0 0 / 0.5);
	}

	.tile[aria-pressed='true'] .name {
		background: var(--bone);
		color: #0a0e12;
	}

	.tile:disabled {
		opacity: 0.42;
	}

	.tile:not(:disabled):active {
		transform: scale(0.96);
	}

	@media (hover: hover) and (pointer: fine) {
		.tile:not(:disabled, [aria-pressed='true']):hover {
			box-shadow: 0 0 0 2px rgb(233 226 211 / 0.55);
		}
	}
</style>
