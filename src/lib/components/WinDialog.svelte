<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { ROLE_ART } from '$lib/card-art';
	import type { WinResult } from '$lib/types/game';

	interface Props {
		open: boolean;
		winResult: WinResult | null;
		onClose: () => void;
	}

	let { open = $bindable(), winResult, onClose }: Props = $props();
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content class="sm:max-w-xl">
			{#if winResult}
				<img
					src={ROLE_ART[winResult.winner === 'good' ? 'good-politician' : 'corrupt-politician']}
					alt=""
					width="900"
					height="1260"
					class="mx-auto h-auto max-h-[45dvh] w-auto"
				/>
			{/if}
			<AlertDialog.Header>
				<AlertDialog.Title
					class="text-4xl {winResult?.winner === 'good' ? 'text-good' : 'text-corrupt'}"
				>
					{#if winResult?.winner === 'good'}
						The Republic Holds
					{:else if winResult?.winner === 'bad'}
						Korapsyon Prevails
					{:else}
						Game over
					{/if}
				</AlertDialog.Title>
				<AlertDialog.Description class="text-card-foreground text-lg">
					{winResult?.reason ?? ''}
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Action onclick={onClose}>Close</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
