<script lang="ts">
	import { fade } from 'svelte/transition';
	import { spectatorFlavor } from '$lib/spectator-flavor';
	import MessageSquare from '@lucide/svelte/icons/message-square';

	const flavor = spectatorFlavor('discussion-open');
</script>

<div
	transition:fade={{ duration: 400 }}
	class="flex flex-col items-center justify-center text-center p-8"
>
	<div class="rounded-2xl border border-sky-500/30 bg-sky-950/40 p-10 max-w-md w-full shadow-2xl space-y-5">
		<div class="flex justify-center">
			<div class="h-16 w-16 rounded-full bg-sky-500/10 flex items-center justify-center">
				<MessageSquare class="h-8 w-8 text-sky-400" />
			</div>
		</div>
		<div class="space-y-2">
			<h2 class="text-3xl font-black text-sky-400 tracking-tight">OPEN FLOOR</h2>
			<p class="text-base font-medium text-foreground">
				You may now discuss what is happening in our Country.
			</p>
		</div>
		<p class="text-sm italic text-muted-foreground">"{flavor}"</p>
	</div>
</div>
