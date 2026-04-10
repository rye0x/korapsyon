<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import Send from '@lucide/svelte/icons/send';

	interface Props {
		open: boolean;
		targetName: string;
		targetId: string;
		onSend: (targetId: string, targetName: string, message: string) => void;
		onClose: () => void;
	}

	let { open = $bindable(), targetName, targetId, onSend, onClose }: Props = $props();

	let messageText = $state('');

	function handleSend() {
		if (!messageText.trim()) return;
		onSend(targetId, targetName, messageText.trim());
		messageText = '';
		open = false;
		onClose();
	}

	function handleClose() {
		messageText = '';
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) handleClose(); }}>
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col gap-4 py-2">
			<div>
				<Dialog.Title class="text-lg">Send Message to {targetName}</Dialog.Title>
				<Dialog.Description class="text-sm text-muted-foreground">
					This message will pop up on their screen immediately.
				</Dialog.Description>
			</div>

			<textarea
				class="w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[100px] resize-none"
				placeholder="Type your message..."
				bind:value={messageText}
				onkeydown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSend(); }}
			></textarea>

			<div class="flex justify-end gap-2">
				<Button variant="outline" onclick={handleClose}>Cancel</Button>
				<Button onclick={handleSend} disabled={!messageText.trim()} class="gap-2">
					<Send class="h-4 w-4" />
					Send
				</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
