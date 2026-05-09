<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';

	interface Props {
		open: boolean;
		targetName: string;
		onConfirm: () => void;
		onCancel: () => void;
	}

	let { open = $bindable(), targetName, onConfirm, onCancel }: Props = $props();
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Portal>
		<AlertDialog.Overlay />
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title class="flex items-center gap-2">
					<ArrowRightLeft class="h-5 w-5 text-brand-indigo" />
					Transfer Admin to {targetName}?
				</AlertDialog.Title>
				<AlertDialog.Description>
					You will become a regular player and <strong>{targetName}</strong> will become the new administrator (moderator). Everyone will briefly reconnect.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel onclick={onCancel}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action
					class="bg-brand-indigo hover:bg-brand-indigo"
					onclick={onConfirm}
				>
					Transfer Admin
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
