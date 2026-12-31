<script lang="ts">
	import { browser } from '$app/environment';

	interface Props {
		value: string;
		size?: number;
	}

	let { value, size = 160 }: Props = $props();
	let dataUrl = $state('');

	$effect(() => {
		if (!browser || !value) return;
		let cancelled = false;
		import('qrcode').then(({ default: QRCode }) => {
			if (cancelled) return;
			QRCode.toDataURL(value, {
				width: size,
				margin: 1,
				color: { dark: '#000000', light: '#ffffff' }
			}).then((url) => {
				if (!cancelled) dataUrl = url;
			});
		});
		return () => {
			cancelled = true;
		};
	});
</script>

{#if dataUrl}
	<img src={dataUrl} alt="Scan to join" width={size} height={size} class="h-auto max-w-full" />
{:else}
	<div class="animate-pulse rounded-md bg-muted" style="width: {size}px; height: {size}px;"></div>
{/if}
