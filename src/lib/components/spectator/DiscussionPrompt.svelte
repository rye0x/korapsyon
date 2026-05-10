<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { spectatorFlavor } from '$lib/spectator-flavor';

	const flavor = spectatorFlavor('discussion-open');
</script>

<div
	transition:fade={{ duration: 350 }}
	class="flex h-full w-full flex-col items-center justify-center gap-5 px-6 py-6 text-center"
>
	<p
		in:fly={{ y: -6, duration: 300 }}
		class="brand-label text-lg tracking-[0.32em] sm:text-2xl md:text-3xl"
		style="color: var(--color-brand-indigo);"
	>
		BUKAS NA DISKUSYON
	</p>

	<h1
		in:fly={{ y: 8, duration: 350, delay: 80 }}
		class="brand-display max-w-6xl text-balance text-4xl uppercase leading-tight sm:text-6xl md:text-7xl"
		style="color: var(--color-brand-indigo);"
	>
		Maaari na ninyong pag-usapan ang mga nangyayari sa ating Bayan.
	</h1>

	<p
		in:fly={{ y: 6, duration: 300, delay: 160 }}
		class="max-w-3xl text-base italic text-muted-foreground sm:text-xl md:text-2xl"
	>
		"{flavor}"
	</p>
</div>
