<script lang="ts" module>
	export interface BarAction {
		label: string;
		/** Key names shown to keyboard players. */
		keys: string[];
		/** Button name shown while a controller is connected. */
		pad: string;
		/** Leave out for a plain hint, such as how to move. */
		run?: () => void;
	}
</script>

<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { gamepad } from '$lib/gamepad.svelte';
	import { playBack } from '$lib/sounds';

	interface Props {
		actions?: BarAction[];
	}

	let { actions = [] }: Props = $props();

	/** Esc or the controller's B button goes back to the menu, unless a dialog is open. */
	function goBack(): void {
		if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
		playBack();
		goto(resolve('/'));
	}

	$effect(() =>
		gamepad.on((button) => {
			if (button === 'b') goBack();
		})
	);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && goBack()} />

{#snippet prompt(keys: string[], pad: string)}
	<span class="keys" class:pad={gamepad.connected} aria-hidden="true">
		{#if gamepad.connected}<kbd>{pad}</kbd>
		{:else}{#each keys as key (key)}<kbd>{key}</kbd>{/each}{/if}
	</span>
{/snippet}

<!-- The strip along the bottom of every menu screen: the way back, and what the buttons do. -->
<nav class="bar" aria-label="Page">
	<a class="item" href={resolve('/')} onclick={playBack} data-no-ui-sound>
		<ArrowLeft class="arrow size-5" />
		{@render prompt(['Esc'], 'B')}
		Back
	</a>
	<div class="actions">
		{#each actions as action (action.label)}
			{#if action.run}
				<button type="button" class="item" onclick={action.run} data-no-ui-sound>
					{@render prompt(action.keys, action.pad)}
					{action.label}
				</button>
			{:else}
				<span class="item hint" aria-hidden="true">
					{@render prompt(action.keys, action.pad)}
					{action.label}
				</span>
			{/if}
		{/each}
	</div>
</nav>

<style>
	.bar {
		position: sticky;
		z-index: 20;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.35rem clamp(0.5rem, 3vw, 3rem) max(0.35rem, env(safe-area-inset-bottom));
		border-top: 1px solid rgb(233 226 211 / 0.14);
		background: #040608;
		color: var(--bone);
	}

	.actions {
		display: flex;
		gap: 0.5rem;
	}

	.item {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border-radius: 0.35rem;
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color 150ms ease,
			transform 160ms var(--ease-out-strong);
	}

	.item:not(.hint):active {
		transform: scale(0.97);
	}

	.hint {
		color: rgb(233 226 211 / 0.7);
		font-weight: 400;
	}

	.keys {
		display: inline-flex;
		gap: 0.25rem;
	}

	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 1.75rem;
		height: 1.75rem;
		padding: 0 0.45rem;
		border: 1px solid rgb(233 226 211 / 0.4);
		border-radius: 0.3rem;
		font-family: var(--font-body);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.pad kbd {
		border-radius: 1rem;
	}

	/* With a mouse the key names say enough; on a phone there are no keys to show. */
	@media (hover: hover) and (pointer: fine) {
		.bar :global(.arrow) {
			display: none;
		}

		.item:not(.hint):hover {
			background: rgb(233 226 211 / 0.12);
		}
	}

	@media (hover: none) {
		.keys:not(.pad),
		.hint {
			display: none;
		}
	}
</style>
