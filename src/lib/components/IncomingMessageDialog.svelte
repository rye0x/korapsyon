<script lang="ts">
	import type { AdminMessage } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';

	interface Props {
		open: boolean;
		message: AdminMessage | null;
		onDismiss: () => void;
	}

	let { open = $bindable(), message, onDismiss }: Props = $props();

	function handleDismiss() {
		open = false;
		onDismiss();
	}
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) handleDismiss(); }}>
	<Dialog.Content showCloseButton={false}>
		<Dialog.Title>Message from the moderator</Dialog.Title>
		<Dialog.Description class="text-card-foreground text-lg whitespace-pre-wrap">
			{message?.message ?? ''}
		</Dialog.Description>
		<Button onclick={handleDismiss} size="lg">Got it</Button>
	</Dialog.Content>
</Dialog.Root>
