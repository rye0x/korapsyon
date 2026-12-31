<script lang="ts">
	import type { Role } from '$lib/types/game';
	import { CARD_BACK, flatCard } from '$lib/tcg';
	import { playCard } from '$lib/sounds';

	interface Props {
		role: Role;
		/** The first time the card has been looked at and put down. */
		onSeen?: () => void;
	}

	let { role, onSeen }: Props = $props();

	/** Face up only while it is held, so a neighbour never gets a second look. */
	let held = $state(false);

	function lift(): void {
		if (held) return;
		held = true;
		playCard();
	}

	function drop(): void {
		if (!held) return;
		held = false;
		playCard();
		onSeen?.();
	}

	function handleKey(e: KeyboardEvent, down: boolean): void {
		if (e.key !== ' ' && e.key !== 'Enter') return;
		e.preventDefault();
		if (down) lift();
		else drop();
	}
</script>

<svelte:window onblur={drop} />
<svelte:document onvisibilitychange={drop} />

<div class="holder">
	<div class="fit">
		<button
			type="button"
			class="card"
			class:held
			aria-label="Hold to see your card"
			aria-pressed={held}
			onpointerdown={(e) => {
				if (e.button !== 0) return;
				e.currentTarget.setPointerCapture(e.pointerId);
				lift();
			}}
			onpointerup={drop}
			onpointercancel={drop}
			onlostpointercapture={drop}
			onkeydown={(e) => handleKey(e, true)}
			onkeyup={(e) => handleKey(e, false)}
			onblur={drop}
			oncontextmenu={(e) => e.preventDefault()}
		>
			<span class="turn">
				<img class="back" src={CARD_BACK} alt="" width="900" height="1260" draggable="false" />
				<img
					class="front"
					src={flatCard(role.type)}
					alt=""
					width="900"
					height="1260"
					draggable="false"
				/>
			</span>
		</button>
	</div>
	<p class="hint" aria-hidden="true">{held ? 'Let go to hide it' : 'Hold to see your card'}</p>
	<p class="sr-only" role="status">{held ? `Your card: ${role.name}.` : ''}</p>
</div>

<style>
	.holder {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		justify-items: center;
		gap: 0.6rem;
		width: 100%;
		height: 100%;
		min-height: 0;
	}

	/* The largest card that fits both ways. */
	.fit {
		display: grid;
		place-items: center;
		width: 100%;
		container-type: size;
	}

	.card {
		width: min(100cqw, 100cqh * 5 / 7);
		aspect-ratio: 5 / 7;
		perspective: 1100px;
		touch-action: none;
		-webkit-touch-callout: none;
	}

	.card:focus-visible {
		outline-offset: 6px;
	}

	/* Slow enough to feel like a card, and quicker to hide than to show. */
	.turn {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		transition: transform 190ms var(--ease-out-strong);
	}

	.held .turn {
		transform: rotateY(180deg) scale(1.04);
		transition-duration: 380ms;
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: 5%;
		filter: drop-shadow(0 16px 28px rgb(0 0 0 / 0.6));
		backface-visibility: hidden;
		object-fit: contain;
		pointer-events: none;
	}

	.front {
		transform: rotateY(180deg);
	}

	.hint {
		font-weight: 600;
	}

	@media (prefers-reduced-motion: reduce) {
		.turn {
			transition: none;
		}
	}
</style>
