<script lang="ts">
	import { fade } from 'svelte/transition';

	interface Props {
		count: 3 | 2 | 1;
	}

	let { count }: Props = $props();
</script>

<div in:fade={{ duration: 150 }} class="text-center">
	<p class="brand-label text-2xl">Magsisimula sa</p>
	<p class="figure text-[clamp(10rem,34vh,20rem)] font-extrabold">{count}</p>
</div>
