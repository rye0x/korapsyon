<script lang="ts">
	import type { Trackers } from '$lib/types/game';

	interface Props {
		trackers: Trackers;
		/** Above the Kaban, between the two funds. */
		title: string;
		labels?: { good: string; corrupt: string; kaban: string };
		large?: boolean;
	}

	let {
		trackers,
		title,
		labels = { good: 'Public Spending', corrupt: 'Corruption Fund', kaban: 'Kaban ng Bayan' },
		large = false
	}: Props = $props();

	const share = (value: number, target: number) =>
		target > 0 ? Math.min(1, Math.max(0, value / target)) : 0;
</script>

{#snippet fund(label: string, value: number, target: number, side: 'good' | 'corrupt')}
	<div class="fund {side}">
		<p class="line">
			<span class="label">{label}</span>
			<span class="value">{value}<small>/{target}</small></span>
		</p>
		<div
			class="track"
			role="progressbar"
			aria-label={label}
			aria-valuenow={Math.min(Math.max(value, 0), target)}
			aria-valuetext="{value} of {target}"
			aria-valuemin={0}
			aria-valuemax={target}
		>
			<div class="fill" style:transform="scaleX({share(value, target)})"></div>
		</div>
	</div>
{/snippet}

<!-- Both funds race to the middle, like the health bars of a fighting game. -->
<div class="hud" class:large>
	{@render fund(labels.good, trackers.publicSpending, trackers.publicSpendingTarget, 'good')}
	<div class="middle">
		<p class="title">{title}</p>
		<p class="kaban">
			<span>{labels.kaban}</span> <b>{trackers.kabanNgBayan}</b>
		</p>
	</div>
	{@render fund(labels.corrupt, trackers.corruptionFund, trackers.corruptionFundTarget, 'corrupt')}
</div>

<style>
	.hud {
		--bar: 1.1rem;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: end;
		gap: clamp(0.75rem, 2vw, 1.75rem);
	}

	.fund {
		--tone: #4a82c9;
		--tone-deep: #23569c;
	}

	.corrupt {
		--tone: #e23a42;
		--tone-deep: #a3141b;
	}

	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.3rem;
	}

	.corrupt .line {
		flex-direction: row-reverse;
	}

	.label {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.value {
		font-family: var(--font-display);
		font-size: 1.75rem;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	small {
		font-size: 0.62em;
		opacity: 0.75;
	}

	.track {
		height: var(--bar);
		overflow: hidden;
		border-radius: 0.2rem;
		background: rgb(5 8 11 / 0.75);
		box-shadow: 0 0 0 2px rgb(233 226 211 / 0.28);
		transform: skewX(-14deg);
	}

	.corrupt .track {
		transform: skewX(14deg);
	}

	.fill {
		height: 100%;
		background: linear-gradient(180deg, var(--tone), var(--tone-deep));
		transform-origin: left;
		transition: transform 700ms var(--ease-out-strong);
	}

	.corrupt .fill {
		transform-origin: right;
	}

	.middle {
		text-align: center;
	}

	.title {
		font-family: var(--font-display);
		font-size: 1.875rem;
		font-weight: 900;
		line-height: 0.95;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.kaban {
		white-space: nowrap;
	}

	.kaban b {
		font-family: var(--font-display);
		font-size: 1.35em;
		font-weight: 900;
	}

	.large {
		--bar: clamp(1.25rem, 2.6vh, 2rem);
		font-size: 1.125rem;
	}

	.large .title {
		font-size: clamp(2rem, 3.4vw, 3.25rem);
	}

	.large .value {
		font-size: 2.5rem;
	}

	/* On a phone the title takes its own row and the two bars meet under it. */
	@media (max-width: 700px) {
		.hud {
			--bar: 0.85rem;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.4rem 0.6rem;
		}

		.middle {
			display: flex;
			grid-column: 1 / -1;
			grid-row: 1;
			align-items: baseline;
			justify-content: space-between;
		}

		.title {
			font-size: 1.5rem;
		}

		.label {
			font-size: 0.875rem;
		}

		.value {
			font-size: 1.375rem;
		}
	}
</style>
