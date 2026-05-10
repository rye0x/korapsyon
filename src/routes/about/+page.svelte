<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import HeroLayout from '$lib/components/HeroLayout.svelte';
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

<HeroLayout prefix="About" hideSubtitle>
	<div bind:this={containerEl} class="about-col">
		<div class="mb-6 flex items-center justify-end gap-3">
			<Button href="/" variant="ghost" size="sm" class="brand-label about-btn">← Back</Button>
			<Button href="/docs/" variant="secondary" size="sm" class="brand-label">See the docs</Button>
		</div>

		<div class="about-row">
			<section class="left-side text-left">
				<h2 class="brand-display about-h2 text-2xl sm:text-3xl">The Project</h2>

				<div class="about-body mt-3 space-y-3 text-base leading-7 sm:text-lg">
					<p>
						This site accompanies our work for
						<strong class="font-semibold">Math 197 — Game Theory</strong>. It is a small interactive
						project focused on incentives, equilibria, and how local choices can produce surprising
						global outcomes.
					</p>
					<p>
						The gameplay is inspired by <strong class="font-semibold">Werewolf</strong> (social
						deduction) and similar party games, reframed as a game theory experiment. Roles encode
						private information; the public discussion encodes the strategy.
					</p>
				</div>
			</section>

			<div class="right-side">
				<article class="about-card">
					<span class="brand-label text-sm text-[color:var(--color-brand-gold)]">I.</span>
					<h3 class="brand-display mt-1 mb-2 text-2xl">Vigilance</h3>
					<p class="text-base leading-7">
						The all-seeing eye represents oversight. In Korapsyon, every action leaves a trace — the
						question is who is reading them.
					</p>
				</article>
				<article class="about-card">
					<span class="brand-label text-sm text-[color:var(--color-brand-gold)]">II.</span>
					<h3 class="brand-display mt-1 mb-2 text-2xl">Eight Rays</h3>
					<p class="text-base leading-7">
						The Philippine sun's eight rays — eight provinces — anchor the brand to a national story
						of accountability and pride.
					</p>
				</article>
				<article class="about-card">
					<span class="brand-label text-sm text-[color:var(--color-brand-gold)]">III.</span>
					<h3 class="brand-display mt-1 mb-2 text-2xl">CXCVIII</h3>
					<p class="text-base leading-7">
						Roman numerals, not arithmetic. The batch number is a classical signature: 198, written
						in a register that respects its inheritance.
					</p>
				</article>
			</div>
		</div>

		<hr class="about-divider my-8" />

		<footer class="brand-label text-center text-xs text-[color:var(--color-brand-parchment)]/55">
			<p>© {new Date().getFullYear()} Math CXCVIII · Korapsyon. All rights reserved.</p>
		</footer>
	</div>
</HeroLayout>

<style>
	.about-col {
		width: 100%;
		margin-top: -1rem;
		color: #fffaee;
	}

	.about-row {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.left-side {
		max-width: 36rem;
	}

	.right-side {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		align-items: center;
	}

	@media (min-width: 768px) {
		.about-row {
			flex-direction: row;
			align-items: center;
			gap: 1.5rem;
			justify-content: space-between;
		}
		.left-side {
			flex: 1 1 36rem;
			max-width: 36rem;
		}
		.right-side {
			flex: 1 1 auto;
			align-items: center;
			justify-content: center;
		}
	}

	.about-h2 {
		color: var(--color-brand-gold);
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.7);
	}

	.about-body {
		color: rgba(255, 250, 238, 0.92);
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
	}

	.about-body :global(strong) {
		color: var(--color-brand-gold);
	}

	.about-card {
		border: 1px solid rgba(255, 215, 107, 0.3);
		background: rgba(10, 11, 22, 0.55);
		backdrop-filter: blur(2px);
		color: rgba(255, 250, 238, 0.88);
		border-radius: 1rem;
		padding: 1.75rem 2rem;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
		width: 100%;
		max-width: 30rem;
	}

	.about-divider {
		border-color: rgba(255, 215, 107, 0.25);
	}

	:global(.about-btn) {
		color: rgba(255, 250, 238, 0.85);
	}
</style>
