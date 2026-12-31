<script lang="ts">
	import day from '$lib/assets/skyline.webp';
	import night from '$lib/assets/skyline-night.webp';

	interface Props {
		isNight: boolean;
	}

	let { isNight }: Props = $props();
</script>

<div class="sky" aria-hidden="true">
	<img src={day} alt="" />
	<img src={night} alt="" class:off={!isNight} />
</div>

<style>
	.sky,
	img {
		position: absolute;
		inset: 0;
	}

	.sky {
		z-index: -1;
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center bottom;
		transition: opacity 600ms ease;
	}

	.off {
		opacity: 0;
	}
</style>
