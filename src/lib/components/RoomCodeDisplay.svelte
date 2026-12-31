<script lang="ts">
	import { Button } from '$lib/components/ui/button';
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
		/** Show the QR code next to the room code, not only in the dialog. */
		showQr?: boolean;
	}

	let { code, showQr = false }: Props = $props();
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

		if (navigator.share) {
			try {
				await navigator.share({
					title: 'Korapsyon',
					text: `Join my Korapsyon room: ${code}`,
					url: joinUrl
				});
			} catch (err) {
				if ((err as Error).name !== 'AbortError') {
					await copyToClipboard(joinUrl);
				}
			}
		} else {
			await copyToClipboard(joinUrl);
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

<section class="panel p-4 sm:p-5">
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
		<div>
			<h2 class="text-lg">Room code</h2>
			<p class="figure mt-1 text-[clamp(3rem,14vw,5rem)] tracking-[0.06em]">{code}</p>
		</div>
		{#if showQr && joinUrl}
			<button
				type="button"
				class="hidden rounded-md bg-white p-2 sm:block"
				aria-label="Enlarge QR code"
				onclick={() => (showQrDialog = true)}
			>
				<QRCode value={joinUrl} size={132} />
			</button>
		{/if}
	</div>
	<div class="mt-3 flex flex-wrap gap-2">
		<Button variant="outline" onclick={shareRoom}><Share2 /> Share</Button>
		<Button variant="outline" onclick={copyCode}>
			{#if copied}<Check /> Copied{:else}<Copy /> Copy{/if}
		</Button>
		<Button variant="outline" onclick={() => (showQrDialog = true)}><QrCode /> QR</Button>
	</div>
</section>

<Dialog.Root bind:open={showQrDialog}>
	<Dialog.Content class="justify-items-center text-center" interactOutsideBehavior="close">
		<Dialog.Title class="text-3xl">Scan to join</Dialog.Title>
		{#if joinUrl}
			<div class="rounded-lg bg-white p-4">
				<QRCode value={joinUrl} size={320} />
			</div>
		{/if}
		<Dialog.Description class="text-card-foreground text-base">
			Or enter the code <span class="figure text-2xl">{code}</span>
		</Dialog.Description>
	</Dialog.Content>
</Dialog.Root>
