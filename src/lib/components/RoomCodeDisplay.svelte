<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import Copy from '@lucide/svelte/icons/copy';
	import Check from '@lucide/svelte/icons/check';
	import Share2 from '@lucide/svelte/icons/share-2';
	import { toast } from 'svelte-sonner';

	interface Props {
		code: string;
	}

	let { code }: Props = $props();
	let copied = $state(false);

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			toast.success('Room code copied to clipboard');
			setTimeout(() => (copied = false), 2000);
		} catch {
			toast.error('Failed to copy room code');
		}
	}

	async function shareRoom() {
		const url = `${window.location.origin}/room/${code}`;
		
		if (navigator.share) {
			try {
				await navigator.share({
					title: 'Join my game session',
					text: `Join my game session with code: ${code}`,
					url
				});
			} catch (err) {
				if ((err as Error).name !== 'AbortError') {
					await copyToClipboard(url);
				}
			}
		} else {
			await copyToClipboard(url);
		}
	}

	async function copyToClipboard(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			toast.success('Room link copied to clipboard');
		} catch {
			toast.error('Failed to copy link');
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="text-lg">Room Code</Card.Title>
		<Card.Description>Share this code with others to let them join</Card.Description>
	</Card.Header>
	<Card.Content>
		<div class="flex items-center gap-2">
			<div
				class="flex-1 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 px-4 py-3 text-center"
			>
				<span class="font-mono text-3xl font-bold tracking-[0.3em] text-primary">
					{code}
				</span>
			</div>
			<div class="flex flex-col gap-2">
				<Button variant="outline" size="icon" onclick={copyCode} title="Copy code">
					{#if copied}
						<Check class="h-4 w-4 text-green-500" />
					{:else}
						<Copy class="h-4 w-4" />
					{/if}
				</Button>
				<Button variant="outline" size="icon" onclick={shareRoom} title="Share room">
					<Share2 class="h-4 w-4" />
				</Button>
			</div>
		</div>
	</Card.Content>
</Card.Root>
