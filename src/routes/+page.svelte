<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import bgImage from '$lib/assets/bg.png';
</script>

<main style="background-image: url({bgImage});">
	<div class="overlay"></div>
	<div class="content">
		<h1 class="title">Korupsyon</h1>
		<p class="subtitle">A social deduction game of governance, theft, and accountability</p>
		<nav class="nav-links">
			<Button href="/play" size="lg" class="nav-btn">Play</Button>
			<Button href="/docs/" size="lg" variant="outline" class="nav-btn">Docs</Button>
			<Button href="/about" size="lg" variant="outline" class="nav-btn">About</Button>
		</nav>
	</div>
</main>

<style>
	main {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
		background-size: cover;
		background-position: center;
		background-repeat: no-repeat;
	}

	.overlay {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to bottom,
			rgba(0, 0, 0, 0.6) 0%,
			rgba(0, 0, 0, 0.75) 50%,
			rgba(0, 0, 0, 0.85) 100%
		);
	}

	.content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
		text-align: center;
		padding: 2rem;
	}

	.title {
		font-size: clamp(3rem, 8vw, 5rem);
		font-weight: 800;
		letter-spacing: -0.03em;
		color: white;
		text-shadow: 0 2px 20px rgba(0, 0, 0, 0.5);
		animation: fade-slide-up 0.6s ease-out both;
	}

	.subtitle {
		color: rgba(255, 255, 255, 0.8);
		font-size: clamp(0.95rem, 2.5vw, 1.25rem);
		max-width: 28rem;
		line-height: 1.5;
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.4);
		animation: fade-slide-up 0.6s ease-out 0.15s both;
	}

	.nav-links {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		max-width: 16rem;
		margin-top: 0.5rem;
	}

	.nav-links :global(.nav-btn) {
		width: 100%;
		font-size: 1.1rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		backdrop-filter: blur(8px);
	}

	.nav-links :global(.nav-btn:nth-child(1)) {
		animation: fade-slide-up 0.6s ease-out 0.3s both;
	}

	.nav-links :global(.nav-btn:nth-child(2)) {
		animation: fade-slide-up 0.6s ease-out 0.45s both;
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
		color: white;
	}

	.nav-links :global(.nav-btn:nth-child(2):hover) {
		background: rgba(255, 255, 255, 0.2);
		border-color: rgba(255, 255, 255, 0.5);
	}

	.nav-links :global(.nav-btn:nth-child(3)) {
		animation: fade-slide-up 0.6s ease-out 0.6s both;
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
		color: white;
	}

	.nav-links :global(.nav-btn:nth-child(3):hover) {
		background: rgba(255, 255, 255, 0.2);
		border-color: rgba(255, 255, 255, 0.5);
	}

	@keyframes fade-slide-up {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
