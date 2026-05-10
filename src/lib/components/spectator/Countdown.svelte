<script lang="ts">
	import { scale } from 'svelte/transition';

	interface Props {
		count: 3 | 2 | 1;
	}

	let { count }: Props = $props();
</script>

<div
	transition:scale={{ duration: 300, start: 0.6 }}
	class="flex flex-col items-center justify-center gap-4"
>
	<p class="brand-label text-sm tracking-[0.25em] text-muted-foreground">Magsisimula sa</p>
	<div class="brand-display text-9xl font-black tabular-nums leading-none text-[color:var(--color-brand-gold-dark)] drop-shadow-2xl">
		{count}
	</div>
	<p class="text-xs italic text-muted-foreground">Ipaghanda ang inyong mga sarili…</p>
</div>
