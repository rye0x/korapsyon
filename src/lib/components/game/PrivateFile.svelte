<script lang="ts">
	import type { CoaReport, Role, Trackers } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import TrackerBar from '$lib/components/TrackerBar.svelte';
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';

	interface Props {
		open: boolean;
		role: Role | null;
		trackers: Trackers;
		isPresident: boolean;
		reports: CoaReport[];
		isSilenced: boolean;
	}

	let { open = $bindable(), role, trackers, isPresident, reports, isSilenced }: Props = $props();
</script>

<!--
	One file for everything only this player may know. Every phone has the same button
	for it, so nobody can tell from across the table who has something to read.
-->
<Dialog.Root bind:open>
	<Dialog.Content>
		<Dialog.Header class="pe-10 text-start">
			<Dialog.Title class="text-4xl font-black uppercase">{role?.name ?? 'My file'}</Dialog.Title>
			<Dialog.Description>For your eyes only. Check who is next to you.</Dialog.Description>
		</Dialog.Header>

		{#if role}
			{#if role.type === 'coa'}
				<section class="audits">
					<h3>Audit reports</h3>
					{#if isSilenced}
						<p class="text-corrupt">
							You have been silenced. You cannot speak in Discussion this year.
						</p>
					{/if}
					{#each reports.toReversed() as report, i (i)}
						<p class="report">
							<span>Year {report.year}: {report.projectName}</span>
							<b class={report.kickbackOccurred ? 'text-corrupt' : 'text-good'}
								>{report.kickbackOccurred ? 'A kickback was taken' : 'No kickback'}</b
							>
						</p>
					{:else}
						<p>None yet. They arrive at night, from Year 2.</p>
					{/each}
				</section>
			{:else if role.type === 'good-politician'}
				<TrackerBar
					label="Public Spending"
					value={trackers.publicSpending}
					target={trackers.publicSpendingTarget}
					tone="good"
				/>
			{:else if role.type === 'corrupt-politician'}
				<TrackerBar
					label="Corruption Fund"
					value={trackers.corruptionFund}
					target={trackers.corruptionFundTarget}
					tone="corrupt"
				/>
			{/if}

			<section>
				<p>{role.description}</p>
				<ul>
					{#each role.abilities as ability (ability)}<li>{ability}</li>{/each}
				</ul>
			</section>

			{#if isPresident}
				<section>
					<h3>As President</h3>
					<ul>
						{#each PRESIDENT_INFO.abilities as ability (ability)}<li>{ability}</li>{/each}
					</ul>
				</section>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>

<style>
	section {
		display: grid;
		gap: 0.6rem;
	}

	h3 {
		font-size: 1.5rem;
	}

	ul {
		display: grid;
		gap: 0.4rem;
		padding-inline-start: 1.1rem;
		list-style: disc;
	}

	.audits {
		padding: 0.9rem 1rem;
		border-radius: 0.35rem;
		background: var(--muted);
	}

	.report {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 1rem;
	}
</style>
