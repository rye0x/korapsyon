<script lang="ts">
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import * as Card from '$lib/components/ui/card';
	import presidentImg from '$lib/assets/character/President.png';
</script>

<Card.Root
	class="shadow-card relative overflow-hidden border-[color:var(--color-brand-gold)]/40 hover:shadow-seal"
>
	<div class="relative z-10">
		<div
			class="relative flex w-full items-center justify-center overflow-hidden border-b border-[color:var(--color-brand-gold)]/40 bg-[radial-gradient(ellipse_at_center,rgba(245,200,66,0.22),rgba(245,241,228,0.4)_70%)]"
		>
			<div class="aspect-[4/3] w-full max-h-72 sm:max-h-80">
				<img
					src={presidentImg}
					alt={PRESIDENT_INFO.name}
					class="h-full w-full object-contain p-4"
					loading="lazy"
				/>
			</div>
			<span
				class="brand-label absolute top-3 right-3 inline-flex items-center rounded-full bg-[color:var(--color-brand-gold)]/15 px-2 py-0.5 text-[0.65rem] text-[color:var(--color-brand-gold-dark)] backdrop-blur"
			>
				In Office
			</span>
		</div>

		<Card.Header class="py-3">
			<Card.Title class="brand-display text-center text-2xl">{PRESIDENT_INFO.name}</Card.Title>
		</Card.Header>
	</div>
</Card.Root>
