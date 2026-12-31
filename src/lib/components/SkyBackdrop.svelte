<script lang="ts">
	interface Props {
		isNight: boolean;
	}

	let { isNight }: Props = $props();
</script>

<!--
	Behind the TV view and the phase banners. Night is the storm over the palace;
	Day is an overcast morning, pale as a case file. The two cross-fade.
-->
<div class="sky" aria-hidden="true">
	<div class="layer day"></div>
	<div class="layer night" class:off={!isNight}></div>
	<div class="grain"></div>
</div>

<style>
	.sky,
	.layer,
	.grain {
		position: absolute;
		inset: 0;
	}

	.sky {
		z-index: -1;
		overflow: hidden;
	}

	.day {
		background:
			radial-gradient(90% 60% at 70% 0%, rgb(255 255 255 / 0.55), transparent 70%),
			linear-gradient(180deg, #d9d6cf 0%, #e8e2d5 55%, #d6cec0 100%);
	}

	.night {
		background:
			radial-gradient(60% 45% at 50% 105%, rgb(200 32 42 / 0.22), transparent 70%),
			radial-gradient(120% 70% at 70% -10%, #1d2831 0%, #0d1318 45%, #06090c 80%);
		transition: opacity 600ms ease;
	}

	.off {
		opacity: 0;
	}

	.grain {
		background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
		opacity: 0.08;
		mix-blend-mode: overlay;
	}
</style>
