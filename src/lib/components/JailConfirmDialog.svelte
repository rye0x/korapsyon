<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import type { PlayerGameState } from '$lib/types/game';

	interface Props {
		open: boolean;
		playerName: string;
		playerState: PlayerGameState | null;
		onConfirm: () => void;
		onCancel: () => void;
	}

	let { open = $bindable(), playerName, playerState, onConfirm, onCancel }: Props = $props();

	const isFirstStrike = $derived((playerState?.strikes ?? 0) === 0);
	const isSecondStrike = $derived((playerState?.strikes ?? 0) === 1);
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>
					{#if isSecondStrike}
						Permanently Eliminate {playerName}?
					{:else}
						Jail {playerName}?
					{/if}
				</AlertDialog.Title>
				<AlertDialog.Description>
					{#if isFirstStrike}
						This is {playerName}'s <strong>first strike</strong>. They will be suspended for 3 years.
					{:else if isSecondStrike}
						This is {playerName}'s <strong>second strike</strong>. They will be <strong class="text-brand-crimson">permanently eliminated</strong> from the game. This cannot be undone.
					{:else}
						Jail {playerName}?
					{/if}
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel onclick={onCancel}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action
					class={isSecondStrike ? 'bg-brand-crimson hover:bg-brand-crimson' : ''}
					onclick={onConfirm}
				>
					{#if isSecondStrike}
						Eliminate
					{:else}
						Jail (Strike {(playerState?.strikes ?? 0) + 1})
					{/if}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
