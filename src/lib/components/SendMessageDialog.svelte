<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';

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
	<Dialog.Content showCloseButton={false}>
		<div>
			<Dialog.Title>Message {targetName}</Dialog.Title>
			<Dialog.Description class="mt-1">It opens on their screen right away.</Dialog.Description>
		</div>
		<textarea
			aria-label="Message"
			class="field min-h-28 resize-none"
			bind:value={messageText}
			onkeydown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSend(); }}
		></textarea>
		<div class="grid grid-cols-2 gap-2">
			<Button variant="outline" onclick={handleClose}>Cancel</Button>
			<Button onclick={handleSend} disabled={!messageText.trim()}>Send</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
