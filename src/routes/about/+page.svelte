<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { attachScopedUiSounds } from '$lib/sounds';

	let containerEl: HTMLElement;

	onMount(() => {
		return attachScopedUiSounds(containerEl);
	});
</script>

<svelte:head>
	<title>About · Korapsyon</title>
	<meta
		name="description"
		content="About Korupsiyon — a Math 197 (Game Theory) project."
	/>
</svelte:head>

<main bind:this={containerEl} class="mx-auto w-full max-w-3xl px-6 py-12">
	<div class="mb-8 flex items-center justify-between gap-3">
		<Button href="/" variant="ghost" size="sm">Back</Button>
		<Button href="/docs/" variant="secondary" size="sm">See the docs</Button>
	</div>

	<header class="space-y-3">
		<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
			About
		</h1>
		<p class="text-pretty text-base text-muted-foreground sm:text-lg">
			<strong class="font-medium text-foreground">Korupsyon 197</strong> is a
			Math 197 project exploring strategic behavior through a game theory lens.
		</p>
	</header>

	<section class="mt-10 space-y-4">
		<h2 class="text-xl font-semibold tracking-tight">Project</h2>
		<div class="space-y-3 text-sm leading-6 text-foreground/90 sm:text-base">
			<p>
				This site accompanies our work for <strong>Math 197 — Game Theory</strong>.
				It’s a small interactive project focused on incentives, equilibria, and how
				local choices can produce surprising global outcomes.
			</p>
			<p>
				The gameplay is inspired by <strong>Werewolf</strong> (social deduction) and
				similar party games, reframed as a game theory experiment.
			</p>
		</div>
	</section>

	<hr class="my-10 border-border" />

	<footer class="text-xs text-muted-foreground sm:text-sm">
		<p>© {new Date().getFullYear()} Corruption 197. All rights reserved.</p>
	</footer>
</main>
