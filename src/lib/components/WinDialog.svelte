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
				<AlertDialog.Title class="brand-display flex items-center gap-2 text-3xl">
					<Trophy
						class="h-7 w-7 {winResult?.winner === 'good'
							? 'text-emerald-700'
							: 'text-[color:var(--color-brand-crimson)]'}"
					/>
					{#if winResult?.winner === 'good'}
						The Republic Holds
					{:else if winResult?.winner === 'bad'}
						Korapsyon Prevails
					{:else}
						Game Over
					{/if}
				</AlertDialog.Title>
				<AlertDialog.Description class="text-base italic">
					{winResult?.reason ?? ''}
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Action class="brand-label" onclick={onClose}>Close</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
