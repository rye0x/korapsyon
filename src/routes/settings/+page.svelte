<script lang="ts">
	import { resolve } from '$app/paths';
	import HeroLayout from '$lib/components/HeroLayout.svelte';
	import { settings } from '$lib/settings.svelte';
	import { playSelect } from '$lib/sounds';

	function setSound(on: boolean): void {
		settings.sound = on;
		playSelect();
	}
</script>

<svelte:head>
	<title>Settings | Korapsyon</title>
</svelte:head>

{#snippet toggle(
	id: string,
	label: string,
	hint: string,
	on: boolean,
	onchange: (on: boolean) => void
)}
	<div class="row">
		<div>
			<span id="{id}-label" class="name">{label}</span>
			<p>{hint}</p>
		</div>
		<button
			type="button"
			role="switch"
			class="switch"
			aria-checked={on}
			aria-labelledby="{id}-label"
			onclick={() => onchange(!on)}
		>
			{on ? 'On' : 'Off'}
		</button>
	</div>
{/snippet}

<HeroLayout title="Settings" back={resolve('/')}>
	<div class="rows">
		{@render toggle(
			'sound',
			'Sound effects',
			'Clicks when you move through menus.',
			settings.sound,
			setSound
		)}
		<div class="row" class:off={!settings.sound}>
			<div>
				<label for="volume" class="name">Volume</label>
				<p>{Math.round(settings.volume * 100)}%</p>
			</div>
			<input
				id="volume"
				type="range"
				min="0"
				max="100"
				step="10"
				value={Math.round(settings.volume * 100)}
				disabled={!settings.sound}
				oninput={(e) => (settings.volume = Number(e.currentTarget.value) / 100)}
				onchange={() => playSelect()}
			/>
		</div>
		{@render toggle(
			'motion',
			'Reduce motion',
			'Stops the moving background and screen animations. Your device setting also counts.',
			settings.reduceMotion,
			(on) => (settings.reduceMotion = on)
		)}
	</div>
</HeroLayout>

<style>
	.rows {
		display: grid;
		gap: 0.5rem;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		padding: 1rem 1.25rem;
		border-left: 3px solid rgb(236 229 214 / 0.15);
		background: rgb(2 4 5 / 0.55);
	}

	.row.off {
		opacity: 0.55;
	}

	.name {
		font-family: var(--title-font);
		font-size: 1.125rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	p {
		margin: 0.15rem 0 0;
		color: rgb(236 229 214 / 0.78);
		font-family: var(--font-body);
		font-size: 0.9375rem;
	}

	.switch {
		flex: none;
		min-width: 4.5rem;
		min-height: 2.75rem;
		border: 1px solid rgb(236 229 214 / 0.4);
		border-radius: 0.25rem;
		color: var(--bone);
		font-family: var(--title-font);
		font-weight: 700;
		letter-spacing: 0.1em;
		transition:
			background-color 150ms ease,
			color 150ms ease,
			transform 160ms var(--ease-out-strong);
	}

	.switch[aria-checked='true'] {
		border-color: var(--blood);
		background: var(--blood);
		color: var(--bone);
	}

	.switch:active {
		transform: scale(0.96);
	}

	input[type='range'] {
		flex: none;
		width: 10rem;
		accent-color: var(--blood);
	}
</style>
