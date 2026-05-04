<script lang="ts">
	import VolumeX from '@lucide/svelte/icons/volume-x';
</script>

<div class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 p-6 text-center backdrop-blur">
	<div class="mb-6 rounded-full bg-orange-500/10 p-6">
		<VolumeX class="h-16 w-16 text-orange-500" />
	</div>
	<h1 class="mb-2 text-4xl font-bold text-orange-500">Silenced</h1>
	<p class="max-w-md text-muted-foreground">
		You have been silenced this round. You cannot speak during Discussion.
	</p>
</div>
