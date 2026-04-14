<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import type { WinResult } from '$lib/types/game';
	import Trophy from '@lucide/svelte/icons/trophy';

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
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title class="flex items-center gap-2 text-xl">
					<Trophy class="h-6 w-6 {winResult?.winner === 'good' ? 'text-emerald-500' : 'text-red-500'}" />
					{#if winResult?.winner === 'good'}
						Good Wins!
					{:else if winResult?.winner === 'bad'}
						Bad Wins!
					{:else}
						Game Over
					{/if}
				</AlertDialog.Title>
				<AlertDialog.Description class="text-base">
					{winResult?.reason ?? ''}
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Action onclick={onClose}>Close</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
