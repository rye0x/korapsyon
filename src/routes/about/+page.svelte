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
	<meta name="description" content="About Korapsyon — a Math 197 (Game Theory) project." />
</svelte:head>

<main bind:this={containerEl} class="bg-background text-foreground min-h-screen">
	<div class="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">
		<div class="mb-10 flex items-center justify-between gap-3">
			<Button href="/" variant="ghost" size="sm" class="brand-label">← Back</Button>
			<Button href="/docs/" variant="secondary" size="sm" class="brand-label">See the docs</Button>
		</div>

		<header class="space-y-5 text-center">
			<span class="brand-badge">Math · CXCVIII</span>

			<h1 class="brand-display text-4xl text-balance sm:text-6xl">About Korapsyon</h1>

			<p class="text-foreground/80 mx-auto max-w-xl font-[var(--font-body)] text-lg leading-relaxed text-pretty italic sm:text-xl">
				A social deduction experiment exploring strategic behavior through a game theory lens.
			</p>
		</header>

		<section class="mt-14 space-y-4">
			<h2 class="brand-display text-2xl sm:text-3xl">The Project</h2>

			<div class="text-foreground/90 space-y-4 text-base leading-7 sm:text-lg">
				<p>
					This site accompanies our work for
					<strong class="text-foreground font-semibold">Math 197 — Game Theory</strong>. It is a
					small interactive project focused on incentives, equilibria, and how local choices can
					produce surprising global outcomes.
				</p>
				<p>
					The gameplay is inspired by <strong class="text-foreground font-semibold">Werewolf</strong>
					(social deduction) and similar party games, reframed as a game theory experiment. Roles
					encode private information; the public discussion encodes the strategy.
				</p>
			</div>
		</section>

		<section class="mt-14 grid gap-4 sm:grid-cols-3">
			<article class="border-border/60 bg-card text-card-foreground rounded-xl border p-5 shadow-card">
				<span class="brand-label text-brand-gold-dark text-xs">I.</span>
				<h3 class="brand-display mt-1 mb-2 text-lg">Vigilance</h3>
				<p class="text-foreground/75 text-sm leading-6">
					The all-seeing eye represents oversight. In Korapsyon, every action leaves a trace — the
					question is who is reading them.
				</p>
			</article>
			<article class="border-border/60 bg-card text-card-foreground rounded-xl border p-5 shadow-card">
				<span class="brand-label text-brand-gold-dark text-xs">II.</span>
				<h3 class="brand-display mt-1 mb-2 text-lg">Eight Rays</h3>
				<p class="text-foreground/75 text-sm leading-6">
					The Philippine sun's eight rays — eight provinces — anchor the brand to a national story
					of accountability and pride.
				</p>
			</article>
			<article class="border-border/60 bg-card text-card-foreground rounded-xl border p-5 shadow-card">
				<span class="brand-label text-brand-gold-dark text-xs">III.</span>
				<h3 class="brand-display mt-1 mb-2 text-lg">CXCVIII</h3>
				<p class="text-foreground/75 text-sm leading-6">
					Roman numerals, not arithmetic. The batch number is a classical signature: 198, written in
					a register that respects its inheritance.
				</p>
			</article>
		</section>

		<hr class="border-border/50 my-12" />

		<footer class="text-muted-foreground brand-label text-center text-xs">
			<p>© {new Date().getFullYear()} Math CXCVIII · Korapsyon. All rights reserved.</p>
		</footer>
	</div>
</main>
