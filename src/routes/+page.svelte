<script lang="ts">
	import { Button } from '$lib/components/ui/button';
</script>

<main>
	<div class="container">
		<h1>Korupsyon</h1>
		<p>A social deduction game of governance, theft, and accountability based on Werewolves Game</p>
		<div class="buttons">
			<Button href="/play" size="lg">Play</Button>
			<Button href="/docs/" size="lg">Docs</Button>
			<Button href="/about" size="lg">About</Button>
		</div>
	</div>
</main>

<style>
	.buttons {
		display: flex;
		gap: 1rem;
	}

	main {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
	}

	.container {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		text-align: center;
	}

	h1 {
		font-size: 3rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	p {
		color: hsl(var(--muted-foreground));
		font-size: 1.125rem;
	}
</style>
