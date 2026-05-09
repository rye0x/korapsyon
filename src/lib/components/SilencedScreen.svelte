<script lang="ts">
	import VolumeX from '@lucide/svelte/icons/volume-x';
</script>

<div
	class="bg-background/95 fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center backdrop-blur"
>
	<div
		class="mb-6 rounded-full border border-[color:var(--color-brand-crimson)]/40 bg-[color:var(--color-brand-crimson)]/10 p-6"
	>
		<VolumeX class="h-16 w-16 text-[color:var(--color-brand-crimson)]" />
	</div>
	<h1 class="brand-display mb-2 text-5xl text-[color:var(--color-brand-crimson)]">Silenced</h1>
	<p class="text-muted-foreground max-w-md italic">
		You have been silenced this round. You cannot speak during Discussion.
	</p>
</div>
