<script lang="ts">
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import * as Card from '$lib/components/ui/card';
	import Star from '@lucide/svelte/icons/star';
</script>

<Card.Root
	class="shadow-card relative overflow-hidden border-[color:var(--color-brand-gold)]/40 hover:shadow-seal"
>
	<div
		class="absolute inset-0 bg-gradient-to-br from-[color:var(--color-brand-gold)]/15 via-[color:var(--color-brand-gold)]/8 to-transparent opacity-60"
	></div>
	<div class="relative z-10">
		<Card.Header class="pb-2">
			<div class="flex items-center gap-3">
				<div
					class="bg-background/80 flex h-12 w-12 items-center justify-center rounded-full border border-[color:var(--color-brand-gold)]/40 backdrop-blur"
				>
					<Star class="h-6 w-6 text-[color:var(--color-brand-gold-dark)]" />
				</div>
				<div>
					<Card.Title class="brand-display text-2xl">{PRESIDENT_INFO.name}</Card.Title>
					<span
						class="brand-label inline-flex items-center rounded-full bg-[color:var(--color-brand-gold)]/15 px-2 py-0.5 text-[0.65rem] text-[color:var(--color-brand-gold-dark)]"
					>
						In Office
					</span>
				</div>
			</div>
		</Card.Header>
		<Card.Content class="space-y-4">
			<p class="text-foreground/80 text-sm leading-relaxed italic">
				{PRESIDENT_INFO.description}
			</p>
			<div class="space-y-2">
				<h4 class="brand-label text-foreground text-xs">Presidential Powers</h4>
				<ul class="space-y-1.5">
					{#each PRESIDENT_INFO.abilities as ability}
						<li class="text-muted-foreground flex items-start gap-2 text-sm">
							<span
								class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--color-brand-gold)]"
							></span>
							<span>{ability}</span>
						</li>
					{/each}
				</ul>
			</div>
		</Card.Content>
	</div>
</Card.Root>
