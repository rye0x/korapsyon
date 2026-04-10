<script lang="ts">
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import * as Card from '$lib/components/ui/card';
	import Star from '@lucide/svelte/icons/star';
</script>

<Card.Root class="relative overflow-hidden border-amber-500/30 hover:shadow-lg shadow-amber-500/20">
	<div class="absolute inset-0 bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-transparent opacity-50"></div>
	<div class="relative z-10">
		<Card.Header class="pb-2">
			<div class="flex items-center gap-3">
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-background/80 backdrop-blur border-amber-500/30 border">
					<Star class="h-6 w-6 text-amber-400" />
				</div>
				<div>
					<Card.Title class="text-xl">{PRESIDENT_INFO.name}</Card.Title>
					<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-400">
						Active
					</span>
				</div>
			</div>
		</Card.Header>
		<Card.Content class="space-y-4">
			<p class="text-sm text-muted-foreground leading-relaxed">
				{PRESIDENT_INFO.description}
			</p>
			<div class="space-y-2">
				<h4 class="text-sm font-semibold text-foreground">President Abilities</h4>
				<ul class="space-y-1.5">
					{#each PRESIDENT_INFO.abilities as ability}
						<li class="flex items-start gap-2 text-sm text-muted-foreground">
							<span class="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"></span>
							<span>{ability}</span>
						</li>
					{/each}
				</ul>
			</div>
		</Card.Content>
	</div>
</Card.Root>
