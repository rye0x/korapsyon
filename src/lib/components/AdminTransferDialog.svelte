<script lang="ts">
	import * as AlertDialog from '$lib/components/ui/alert-dialog';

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
				<AlertDialog.Title>
					Make {targetName} the moderator?
				</AlertDialog.Title>
				<AlertDialog.Description>
					You will become a regular player and <strong>{targetName}</strong> will become the new moderator. Everyone will briefly reconnect.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel onclick={onCancel}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action onclick={onConfirm}>
					Make moderator
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
