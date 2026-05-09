<script lang="ts">
	import type { AdminMessage } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import MessageSquare from '@lucide/svelte/icons/message-square';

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
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col items-center gap-4 py-4">
			<div class="flex h-12 w-12 items-center justify-center rounded-full bg-brand-indigo/10">
				<MessageSquare class="h-6 w-6 text-brand-indigo" />
			</div>
			<div class="text-center">
				<Dialog.Title class="text-lg">Message from Admin</Dialog.Title>
				<Dialog.Description class="text-sm text-muted-foreground">
					The game moderator sent you a message
				</Dialog.Description>
			</div>

			{#if message}
				<div class="w-full rounded-lg border bg-muted/30 p-4">
					<p class="text-sm whitespace-pre-wrap">{message.message}</p>
				</div>
			{/if}

			<Button onclick={handleDismiss} class="w-full">
				Got it
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
