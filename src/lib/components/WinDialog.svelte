<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { cardLayers } from '$lib/tcg';
	import type { WinResult } from '$lib/types/game';

	interface Props {
		open: boolean;
		winResult: WinResult | null;
		onClose: () => void;
	}

	let { open = $bindable(), winResult, onClose }: Props = $props();

	const isGood = $derived(winResult?.winner === 'good');
	function handleClose(): void {
		open = false;
		onClose();
	}

	const FIGURES = {
		good: ['good-politician', 'lawyer', 'ombudsperson'],
		bad: ['corrupt-politician', 'corrupt-politician', 'corrupt-politician']
	};
</script>

<!-- The ending fills the screen: the winners stand over the result. -->
<AlertDialog.Root bind:open>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content
			class="top-0 left-0 grid h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-transparent p-0 sm:max-w-none sm:p-0"
		>
			{#if winResult}
				<div class="ending" class:bad={!isGood}>
					<div class="figures" aria-hidden="true">
						{#each FIGURES[winResult.winner] as id, i (i)}
							<img src={cardLayers(id).figure} alt="" />
						{/each}
					</div>
					<div class="words">
						<AlertDialog.Title class="title">
							{isGood ? 'The Republic Holds' : 'Korapsyon Prevails'}
						</AlertDialog.Title>
						<AlertDialog.Description class="reason">{winResult.reason}</AlertDialog.Description>
						<button type="button" class="big-action" onclick={handleClose}>Close</button>
					</div>
				</div>
			{/if}
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>

<style>
	.ending {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: 100%;
		min-height: 0;
		background: radial-gradient(circle at 50% 38%, #3570bb 0%, #123058 42%, #060a10 82%);
	}

	.ending.bad {
		background: radial-gradient(circle at 50% 38%, #c41a22 0%, #56070c 42%, #0a0506 82%);
	}

	.figures {
		display: flex;
		align-items: end;
		justify-content: center;
		min-height: 0;
		overflow: hidden;
	}

	.figures img {
		width: min(40vw, 62svh);
		max-height: 92%;
		margin-inline: max(-7vw, -9svh);
		object-fit: contain;
		object-position: 50% 100%;
		filter: drop-shadow(0 0 40px rgb(0 0 0 / 0.6)) brightness(0.7);
	}

	.figures img:first-child {
		order: 2;
		z-index: 1;
		width: min(56vw, 80svh);
		max-height: 100%;
		filter: drop-shadow(0 0 40px rgb(0 0 0 / 0.6));
	}

	.figures img:nth-child(2) {
		order: 1;
	}

	.figures img:nth-child(3) {
		order: 3;
	}

	.words {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.75rem 1.25rem max(2rem, env(safe-area-inset-bottom));
		background: #080b0e;
		color: var(--bone);
		text-align: center;
	}

	.words :global(.title) {
		font-size: clamp(3rem, 9vw, 7rem);
		font-weight: 900;
		line-height: 0.88;
		text-transform: uppercase;
		transform: skewX(-7deg);
	}

	.words :global(.reason) {
		color: inherit;
		font-size: 1.25rem;
	}
</style>
