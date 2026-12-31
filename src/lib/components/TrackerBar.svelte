<script lang="ts">
	interface Props {
		label: string;
		value: number;
		target: number;
		tone: 'good' | 'corrupt';
		note?: string;
		large?: boolean;
	}

	let { label, value, target, tone, note, large = false }: Props = $props();

	const fraction = $derived(target > 0 ? Math.min(1, value / target) : 0);
	const textTone = $derived(tone === 'good' ? 'text-good' : 'text-corrupt');
	const fillTone = $derived(tone === 'good' ? 'bg-good' : 'bg-corrupt');
</script>

<div>
	<div class="flex items-baseline justify-between gap-3 {textTone}">
		<span class="brand-label">{label}</span>
		<span class="figure whitespace-nowrap {large ? 'text-3xl' : 'text-xl'}">
			{value}<span class="ms-[0.25em] text-[0.65em]">of {target}</span>
		</span>
	</div>
	<div
		class="bg-muted mt-1.5 overflow-hidden rounded-sm {large ? 'h-4' : 'h-3'}"
		role="progressbar"
		aria-label={label}
		aria-valuenow={Math.min(Math.max(value, 0), target)}
		aria-valuetext="{value} of {target}"
		aria-valuemin={0}
		aria-valuemax={target}
	>
		<div
			class="h-full w-full origin-left transition-transform duration-500 ease-[var(--ease-out-strong)] {fillTone}"
			style:transform="scaleX({fraction})"
		></div>
	</div>
	{#if note}<p class="text-muted-foreground mt-1 text-sm">{note}</p>{/if}
</div>
