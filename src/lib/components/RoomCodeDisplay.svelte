<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import Copy from '@lucide/svelte/icons/copy';
	import Check from '@lucide/svelte/icons/check';
	import Share2 from '@lucide/svelte/icons/share-2';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import { toast } from 'svelte-sonner';
	import QRCode from '$lib/components/QRCode.svelte';
	import { browser } from '$app/environment';
	import { base } from '$app/paths';

	interface Props {
		code: string;
	}

	let { code }: Props = $props();
	let copied = $state(false);
	let showQrDialog = $state(false);

	const joinUrl = $derived(
		browser ? `${window.location.origin}${base}/play?code=${code}` : ''
	);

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
						<Check class="h-4 w-4 text-emerald-700" />
					{:else}
						<Copy class="h-4 w-4" />
					{/if}
				</Button>
				<Button variant="outline" size="icon" onclick={shareRoom} title="Share room">
					<Share2 class="h-4 w-4" />
				</Button>
			</div>
		</div>
		<Button
			variant="outline"
			class="mt-3 w-full gap-2"
			onclick={() => (showQrDialog = true)}
		>
			<QrCode class="h-4 w-4" />
			Show QR Code
		</Button>
	</Card.Content>
</Card.Root>

<Dialog.Root bind:open={showQrDialog}>
	<Dialog.Content
		class="flex flex-col items-center gap-8 p-12 sm:max-w-xl"
		interactOutsideBehavior="close"
	>
		<Dialog.Header class="items-center text-center">
			<Dialog.Title class="text-3xl font-bold">Scan to Join</Dialog.Title>
			<Dialog.Description class="text-base">
				Point your camera at the QR code to join room <span class="font-mono font-bold text-foreground tracking-widest">{code}</span>
			</Dialog.Description>
		</Dialog.Header>

		{#if joinUrl}
			<div class="rounded-3xl border-8 border-primary/20 bg-white p-6 shadow-xl">
				<QRCode value={joinUrl} size={360} />
			</div>
		{/if}

		<p class="text-center text-sm text-muted-foreground">
			You'll be prompted to enter your name after scanning.
		</p>
	</Dialog.Content>
</Dialog.Root>
