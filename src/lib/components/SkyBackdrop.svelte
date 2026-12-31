<script lang="ts">
	import palace from '$lib/assets/palace-still.webp';
	import TitleBackdrop from './TitleBackdrop.svelte';

	interface Props {
		isNight: boolean;
		/** The moving 3D scene, for a TV. Phones and the moderator get a still of it. */
		live?: boolean;
	}

	let { isNight, live = false }: Props = $props();
</script>

<!-- The palace behind every game screen: a storm at night, cold grey light by day. -->
<div class="sky" class:day={!isNight} aria-hidden="true">
	<div class="scene">
		{#if live}<TitleBackdrop />{:else}<img src={palace} alt="" />{/if}
	</div>
	<div class="morning"></div>
	<div class="shade"></div>
</div>

<style>
	.sky,
	.scene,
	.morning,
	.shade,
	img {
		position: absolute;
		inset: 0;
	}

	.sky {
		z-index: -1;
		overflow: hidden;
		background: #05080a;
	}

	.scene {
		filter: brightness(0.8);
		transition: filter 1200ms ease;
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 47% 0%;
	}

	.day .scene {
		filter: brightness(1.7) saturate(0.35) contrast(0.85);
	}

	/* Flat light through cloud: enough to say "morning" without turning the room white. */
	.morning {
		background: linear-gradient(
			180deg,
			rgb(176 190 200 / 0.5),
			rgb(120 134 144 / 0.22) 45%,
			transparent 75%
		);
		opacity: 0;
		transition: opacity 1200ms ease;
	}

	.day .morning {
		opacity: 1;
	}

	.shade {
		background: linear-gradient(
			180deg,
			rgb(4 6 8 / 0.35),
			rgb(4 6 8 / 0.62) 55%,
			rgb(4 6 8 / 0.86)
		);
	}
</style>
