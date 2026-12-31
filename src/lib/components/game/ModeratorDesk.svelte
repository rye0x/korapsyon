<script lang="ts" module>
	import type { VoteChoice } from '$lib/types/game';

	/** Everything the moderator can do. The room page carries these out. */
	export interface ModeratorActions {
		enterNight: () => void;
		enterDay: () => void;
		announceKaban: () => void;
		advanceYear: () => void;
		/** False when it could not be sent. */
		sendAudit: () => boolean;
		steal: (amount: number) => void;
		skipSteal: () => void;
		silenceCoa: () => void;
		tokhang: (id: string) => void;
		autoJail: (id: string) => void;
		jail: (id: string, name: string) => void;
		makePresident: (id: string) => void;
		startProject: () => void;
		chooseForPresident: (projectId: string) => void;
		resendProject: () => void;
		undoProject: () => void;
		setCommittee: (ids: string[]) => void;
		startVoting: () => void;
		castVote: (id: string, vote: VoteChoice) => void;
		closeProject: () => void;
		undo: () => void;
	}
</script>

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import { BALANCE, type RoleType } from '$lib/types/game';
	import { gameStore } from '$lib/stores/game.svelte';
	import { projectArt } from '$lib/card-art';
	import { createRoundGuide, type StepId } from '$lib/round-guide.svelte';
	import { playSelect } from '$lib/sounds';
	import { Button } from '$lib/components/ui/button';
	import AdminUndoButton from '$lib/components/AdminUndoButton.svelte';
	import FundHud from './FundHud.svelte';
	import PlayerPicker from './PlayerPicker.svelte';

	interface Props {
		code: string;
		actions: ModeratorActions;
		/** Whom the Lawyer protects, for actions taken outside the guide. */
		protectedId?: string | null;
		/** The side views, by tab name. */
		players: Snippet;
		log: Snippet;
		room: Snippet;
	}

	let { code, actions, protectedId = $bindable(null), players, log, room }: Props = $props();

	const TABS = [
		{ id: 'guide', label: 'Guide' },
		{ id: 'players', label: 'Players' },
		{ id: 'log', label: 'Log' },
		{ id: 'room', label: 'Room' }
	] as const;

	let tab = $state<(typeof TABS)[number]['id']>('guide');
	let picked = $state<string[]>([]);
	let removal = $state<string[]>([]);
	let committee = $state<string[]>([]);

	const guide = untrack(() => createRoundGuide(code, gameStore.trackers.year));
	const year = $derived(gameStore.trackers.year);
	$effect(() => guide.syncYear(year));
	$effect(() => {
		protectedId = guide.protectedId;
	});

	const step = $derived(guide.current);
	const project = $derived(gameStore.project);
	const kaban = $derived(gameStore.trackers.kabanNgBayan);
	const active = $derived(
		gameStore.playerRoles.filter(
			(p) => (gameStore.playerStates[p.participantId]?.status ?? 'active') === 'active'
		)
	);
	const stealAmount = $derived(Math.min(gameStore.freeCorruptCount, kaban));
	const pendingVoters = $derived(
		project.committeeIds.filter((id) => !project.votes.some((v) => v.participantId === id))
	);

	function nameOf(id: string | null | undefined): string {
		return gameStore.playerRoles.find((p) => p.participantId === id)?.participantName ?? 'Someone';
	}

	/** True when nobody with this role can act tonight. The line is still read, so the table cannot tell. */
	function isAway(role: RoleType): boolean {
		return !active.some((p) => p.role.type === role);
	}

	function go(id: StepId): void {
		playSelect();
		guide.go(id);
		tab = 'guide';
	}

	function next(): void {
		playSelect();
		guide.advance();
	}

	// A choice belongs to its step.
	$effect(() => {
		void step.id;
		picked = [];
		removal = [];
	});
	$effect(() => {
		void project.selectedProject?.id;
		committee = [];
	});

	/** The Lawyer's protection and the President's office both keep a player out of jail. */
	function jailBlock(id: string): string | null {
		if (id === guide.protectedId) return 'Protected';
		return id === gameStore.presidentId ? 'President' : null;
	}

	/** What to read aloud, following docs/guide/moderator-reference.md. */
	const lines = $derived.by((): string[] => {
		switch (step.id) {
			case 'meet':
				return [
					'Read your card on your own phone. Do not show it to anyone. Now everyone, close your eyes.',
					'Corrupt Politicians, open your eyes and quietly look around. Remember each other. You are a team. Close your eyes.',
					'Lawyer, open your eyes. I now know who you are. Close your eyes.',
					'Ombudsperson, open your eyes. I now know who you are. Close your eyes.',
					'COA, open your eyes. I now know who you are. Close your eyes.',
					'Everyone, open your eyes. We begin Year 1.'
				];
			case 'night':
				return ['Everyone, close your eyes.'];
			case 'lawyer':
				return [
					'Lawyer, open your eyes. Point at one player to protect this year.',
					'Lawyer, close your eyes.'
				];
			case 'ombudsperson':
				return [
					'Ombudsperson, open your eyes. Point at one player to investigate.',
					'Ombudsperson, close your eyes.'
				];
			case 'good':
				return [
					'Good Politicians, open your eyes. Auto Jail this year, yes or no?',
					'Good Politicians, close your eyes.'
				];
			case 'corrupt':
				return [
					'Corrupt Politicians, open your eyes. Do you all agree to steal this year?',
					'Suhol, yes or no? Tokhang, yes or no?',
					'Corrupt Politicians, close your eyes.'
				];
			case 'coa':
				return year <= 1
					? ['COA, open your eyes. There is nothing to audit yet. COA, close your eyes.']
					: ['COA, open your eyes and read your file.', 'COA, close your eyes.'];
			case 'day':
				return ['Everyone, open your eyes. We begin the day.'];
			case 'president':
				return gameStore.presidentId
					? [`The President is still ${nameOf(gameStore.presidentId)}.`]
					: [
							'We will now elect a President. The President serves for 2 years and cannot be jailed while in office.',
							'Please vote for your candidate.'
						];
			case 'project':
				switch (project.phase) {
					case 'idle':
					case 'president-selecting':
						return ['President, choose a project on your phone.'];
					case 'committee-selection':
						return [
							`President, choose ${project.selectedProject?.committeeSize === 1 ? '1 player' : `${project.selectedProject?.committeeSize} players`} for the committee.`
						];
					case 'committee-alerted':
						return ['The committee is set.'];
					case 'voting':
						return ['Committee members, cast your secret vote. Support or oppose.'];
					default:
						return [
							project.result === 'success' ? 'The project succeeds.' : 'The project has failed.'
						];
				}
			case 'discussion':
				return ['You may now discuss.'];
			case 'jail':
				return ["We will now hold the jail vote. The President's vote counts as 2. Majority wins."];
			case 'year':
				return ['All active players, please pay 1 in revenue.'];
		}
	});

	/** The step's one main button. Steps with their own controls just move on. */
	const main = $derived.by((): { label: string; run: () => void; disabled?: boolean } => {
		const onward = { label: guide.next ? `Next: ${guide.next.title}` : 'Next', run: next };
		switch (step.id) {
			case 'night':
				return gameStore.phase === 'night'
					? onward
					: { label: 'Start the night', run: () => (actions.enterNight(), next()) };
			case 'day':
				return gameStore.phase === 'day'
					? onward
					: { label: 'Start the day', run: () => (actions.enterDay(), next()) };
			case 'president':
				if (gameStore.presidentId) return onward;
				return {
					label: picked[0] ? `Make ${nameOf(picked[0])} President` : 'Pick the winner',
					disabled: !picked[0],
					run: () => (actions.makePresident(picked[0]), next())
				};
			case 'project':
				switch (project.phase) {
					case 'idle':
						return gameStore.presidentId
							? { label: 'Send the projects to the President', run: actions.startProject }
							: { label: 'Elect a President first', run: () => go('president') };
					case 'president-selecting':
						return { label: 'Waiting for the President', run: () => {}, disabled: true };
					case 'committee-selection': {
						const size = project.selectedProject?.committeeSize ?? 0;
						return {
							label:
								committee.length === size
									? 'Confirm the committee'
									: `Pick ${size - committee.length} more`,
							disabled: committee.length !== size,
							run: () => actions.setCommittee($state.snapshot(committee))
						};
					}
					case 'committee-alerted':
						return { label: 'Start voting', run: actions.startVoting };
					case 'voting':
						return {
							label: `${project.votes.length} of ${project.committeeIds.length} votes in`,
							run: () => {},
							disabled: true
						};
					default:
						return { label: 'Next: Discussion', run: () => (actions.closeProject(), next()) };
				}
			case 'jail':
				return picked[0]
					? {
							label: `Jail ${nameOf(picked[0])}`,
							run: () => (actions.jail(picked[0], nameOf(picked[0])), next())
						}
					: { label: 'No one is jailed', run: next };
			case 'year':
				return { label: `Begin Year ${year + 1}`, run: actions.advanceYear };
			default:
				return onward;
		}
	});
</script>

<div class="desk" data-tab={tab}>
	<div class="hud">
		<FundHud trackers={gameStore.trackers} title="Year {year}, {step.part.toLowerCase()}" />
	</div>

	<nav class="tabs" aria-label="Moderator views">
		{#each TABS as item (item.id)}
			<button
				type="button"
				class="tab {item.id}"
				aria-pressed={tab === item.id}
				onclick={() => (tab = item.id)}>{item.label}</button
			>
		{/each}
	</nav>

	<ol class="steps" aria-label="This year">
		{#each guide.steps as item, i (item.id)}
			{#if i === 0 || guide.steps[i - 1].part !== item.part}<li class="part">{item.part}</li>{/if}
			<li>
				<button
					type="button"
					class="step"
					class:done={i < guide.index}
					aria-current={i === guide.index ? 'step' : undefined}
					onclick={() => go(item.id)}
				>
					<span class="mark" aria-hidden="true"
						>{#if i < guide.index}<Check class="size-4" />{/if}</span
					>
					{item.title}
				</button>
			</li>
		{/each}
	</ol>

	<section class="stage" aria-label="Current step">
		<header>
			<p class="count">Step {guide.index + 1} of {guide.steps.length}</p>
			<h1>{step.title}</h1>
		</header>

		<div class="work">
			<div class="say" class:long={lines.length > 3}>
				<h2>Read aloud</h2>
				{#each lines as line (line)}<p>{line}</p>{/each}
			</div>

			{#if step.id === 'lawyer'}
				{#if isAway('lawyer')}<p class="aside">
						The Lawyer cannot act. Read the lines anyway, so nobody can tell.
					</p>{/if}
				<PlayerPicker
					players={active}
					label="Protected player"
					bind:chosen={
						() => (guide.protectedId ? [guide.protectedId] : []),
						(ids) => (guide.protectedId = ids[0] ?? null)
					}
				/>
				{#if guide.protectedId}
					<p class="aside">
						{nameOf(guide.protectedId)} cannot be jailed or removed this year. The guide remembers this
						for you.
					</p>
				{/if}
			{:else if step.id === 'ombudsperson'}
				{#if isAway('ombudsperson')}<p class="aside">
						The Ombudsperson cannot act. Read the lines anyway, so nobody can tell.
					</p>{/if}
				<PlayerPicker players={active} label="Investigated player" bind:chosen={picked} />
				{#if picked[0]}
					{@const isCorrupt =
						active.find((p) => p.participantId === picked[0])?.role.alignment === 'corrupt'}
					<p class="verdict" class:corrupt={isCorrupt} role="status">
						Show a thumbs {isCorrupt ? 'down' : 'up'}: {nameOf(picked[0])} is {isCorrupt
							? 'bad'
							: 'good'}.
					</p>
				{/if}
			{:else if step.id === 'good'}
				{#if gameStore.trackers.publicSpending < gameStore.autoJailCost}
					<p class="aside">
						They cannot afford it yet: Auto Jail costs {gameStore.autoJailCost} and Public Spending is
						{gameStore.trackers.publicSpending}. Read the line anyway.
					</p>
				{:else}
					<PlayerPicker
						players={active}
						label="Auto Jail target"
						blocked={jailBlock}
						bind:chosen={picked}
					/>
					<Button
						variant="destructive"
						size="lg"
						disabled={!picked[0]}
						onclick={() => {
							actions.autoJail(picked[0]);
							picked = [];
						}}
					>
						{picked[0]
							? `Jail ${nameOf(picked[0])} for ${gameStore.autoJailCost}`
							: 'Pick a player to jail'}
					</Button>
				{/if}
			{:else if step.id === 'corrupt'}
				<div class="deeds">
					<div class="deed">
						<h3>Nakaw</h3>
						{#if guide.stolen !== null}
							<p>
								{guide.stolen > 0
									? `${guide.stolen} stolen from the Kaban.`
									: 'No steal this year.'}
							</p>
						{:else}
							<p>Steal {stealAmount} from the Kaban. All must agree.</p>
							<div class="pair">
								<Button
									disabled={stealAmount === 0}
									onclick={() => {
										const amount = stealAmount;
										actions.steal(amount);
										guide.stolen = amount;
									}}>Steal {stealAmount}</Button
								>
								<Button
									variant="outline"
									onclick={() => {
										actions.skipSteal();
										guide.stolen = 0;
									}}>No steal</Button
								>
							</div>
						{/if}
					</div>
					<div class="deed">
						<h3>Suhol</h3>
						{#if gameStore.coaSilencedThisYear}
							<p>The COA is silenced this year.</p>
						{:else}
							<p>Silence the COA in Discussion. Costs {BALANCE.SILENCE_COA_COST}.</p>
							<Button
								variant="outline"
								disabled={gameStore.trackers.corruptionFund < BALANCE.SILENCE_COA_COST}
								onclick={actions.silenceCoa}>Silence the COA</Button
							>
						{/if}
					</div>
					<div class="deed wide">
						<h3>Tokhang</h3>
						{#if gameStore.trackers.corruptionFund < gameStore.hitmanCost}
							<p>
								Removes a player for good. Costs {gameStore.hitmanCost}, and the fund has {gameStore
									.trackers.corruptionFund}.
							</p>
						{:else}
							<p>Remove a player for good. Costs {gameStore.hitmanCost}.</p>
							<PlayerPicker
								players={active}
								label="Tokhang target"
								blocked={(id) => (id === guide.protectedId ? 'Protected' : null)}
								bind:chosen={removal}
							/>
							<Button
								variant="destructive"
								disabled={!removal[0]}
								onclick={() => {
									actions.tokhang(removal[0]);
									removal = [];
								}}
								>{removal[0]
									? `Remove ${nameOf(removal[0])} for good`
									: 'Pick a player to remove'}</Button
							>
						{/if}
					</div>
				</div>
			{:else if step.id === 'coa' && year > 1}
				{#if guide.auditSent}
					<p class="aside" role="status">Last year's audit is in the COA's file.</p>
				{:else}
					<Button
						size="lg"
						variant="outline"
						onclick={() => {
							guide.auditSent = actions.sendAudit();
						}}>Send last year's audit</Button
					>
				{/if}
				{#if gameStore.coaSilencedThisYear}<p class="aside">
						Suhol: the COA cannot speak in Discussion this year.
					</p>{/if}
			{:else if step.id === 'day'}
				<Button size="lg" variant="outline" onclick={actions.announceKaban}
					>Announce the Kaban: {kaban}</Button
				>
			{:else if step.id === 'president' && !gameStore.presidentId}
				<PlayerPicker players={active} label="Elected President" bind:chosen={picked} />
			{:else if step.id === 'project'}
				{#if project.selectedProject && project.phase !== 'president-selecting'}
					{@const chosen = project.selectedProject}
					<div class="project" class:choosing={project.phase === 'committee-selection'}>
						<img
							src={projectArt(chosen.name)?.image}
							alt=""
							width="900"
							height="1260"
							class:failed={project.result === 'failure'}
						/>
						<div class="detail">
							<h3>{chosen.name}</h3>
							<p>
								Cost {chosen.cost}, kickback {chosen.kickback}, committee of {chosen.committeeSize}
							</p>
							{#if project.phase === 'committee-alerted'}
								<p>{project.committeeIds.map(nameOf).join(', ')}</p>
							{:else if project.phase === 'voting' || project.phase === 'resolved'}
								<ul class="votes">
									{#each project.committeeIds as id (id)}
										{@const vote = project.votes.find((v) => v.participantId === id)?.vote}
										<li>
											<span>{nameOf(id)}</span>
											<b class={vote === 'support' ? 'text-good' : vote ? 'text-corrupt' : ''}
												>{vote === 'support' ? 'Support' : vote ? 'Oppose' : 'Thinking…'}</b
											>
										</li>
									{/each}
								</ul>
							{/if}
							{#if project.phase === 'voting' && pendingVoters.length > 0}
								<details>
									<summary>Vote for someone whose phone is not working</summary>
									{#each pendingVoters as id (id)}
										<div class="proxy">
											<span>{nameOf(id)}</span>
											<Button
												size="sm"
												variant="outline"
												onclick={() => actions.castVote(id, 'support')}>Support</Button
											>
											<Button
												size="sm"
												variant="outline"
												onclick={() => actions.castVote(id, 'oppose')}>Oppose</Button
											>
										</div>
									{/each}
								</details>
							{/if}
							{#if project.phase === 'committee-selection' || project.phase === 'committee-alerted'}
								<Button variant="ghost" onclick={actions.undoProject}
									>Let the President choose again</Button
								>
							{/if}
						</div>
						{#if project.phase === 'committee-selection'}
							<PlayerPicker
								players={active}
								label="Committee"
								max={chosen.committeeSize}
								bind:chosen={committee}
							/>
						{/if}
					</div>
				{:else if project.phase === 'president-selecting'}
					<p class="aside">{gameStore.presidentName} is choosing on their phone.</p>
					<details>
						<summary>The President's phone is not working</summary>
						<div class="pair">
							<Button variant="outline" onclick={actions.resendProject}
								>Show them the choices again</Button
							>
							{#each [project.smallProject, project.largeProject].filter((c) => c != null) as option (option.id)}
								<Button variant="outline" onclick={() => actions.chooseForPresident(option.id)}
									>Choose {option.name}</Button
								>
							{/each}
						</div>
					</details>
				{/if}
			{:else if step.id === 'discussion' && gameStore.coaSilencedThisYear}
				<p class="aside">The COA was silenced and cannot speak this year.</p>
			{:else if step.id === 'jail'}
				<PlayerPicker
					players={active}
					label="Jailed player"
					blocked={jailBlock}
					bind:chosen={picked}
				/>
				{#if guide.protectedId}
					<p class="aside">
						If the table picks {nameOf(guide.protectedId)}, say: “The attempted jailing of {nameOf(
							guide.protectedId
						)}
						has failed due to legal protection.”
					</p>
				{/if}
				{#if picked[0]}
					{@const isSecond = (gameStore.playerStates[picked[0]]?.strikes ?? 0) > 0}
					<p class="verdict corrupt" role="status">
						{isSecond
							? `Second strike: ${nameOf(picked[0])} is out of the game for good.`
							: `First strike: ${nameOf(picked[0])} is jailed for ${BALANCE.JAIL_SUSPENSION_YEARS} years.`}
					</p>
				{/if}
			{:else if step.id === 'year'}
				<p class="aside">
					{active.length} active players add {active.length} to the Kaban ng Bayan, which holds {kaban}.
					Jail terms get one year shorter.
				</p>
			{/if}
		</div>

		<footer>
			<AdminUndoButton onUndo={actions.undo} />
			<button type="button" class="big-action" disabled={main.disabled} onclick={main.run}>
				{main.label}{#if !main.disabled}<ArrowRight class="size-6" />{/if}
			</button>
		</footer>
	</section>

	<aside class="side">
		{#if tab === 'log'}{@render log()}{:else if tab === 'room'}{@render room()}{:else}{@render players()}{/if}
	</aside>
</div>

<style>
	.desk {
		display: grid;
		grid-template-areas:
			'hud hud tabs'
			'steps stage side';
		grid-template-rows: auto minmax(0, 1fr);
		grid-template-columns: 13.5rem minmax(0, 1fr) 21rem;
		gap: 1rem 1.25rem;
		height: 100%;
		min-height: 0;
	}

	.hud {
		grid-area: hud;
	}

	.tabs {
		display: flex;
		grid-area: tabs;
		align-self: end;
		gap: 0.4rem;
	}

	/* The guide is always on a wide screen, so only the side views need tabs there. */
	.tab.guide {
		display: none;
	}

	.tab {
		flex: 1;
		min-height: 2.75rem;
		border-radius: 0.3rem;
		background: rgb(24 32 39 / 0.92);
		font-family: var(--font-display);
		font-size: 1.1875rem;
		font-weight: 800;
		transform: skewX(-7deg);
	}

	.tab[aria-pressed='true'],
	.desk[data-tab='guide'] .tab.players {
		background: var(--bone);
		color: #0a0e12;
	}

	.steps {
		display: grid;
		grid-area: steps;
		align-content: start;
		gap: 0.25rem;
		overflow-y: auto;
		scrollbar-width: none;
	}

	.part {
		margin-top: 0.6rem;
		padding-left: 0.5rem;
		color: rgb(233 226 211 / 0.7);
		font-weight: 600;
	}

	.part:first-child {
		margin-top: 0;
	}

	.step {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 2.6rem;
		padding: 0 0.75rem 0 0.4rem;
		border-radius: 0.3rem;
		background: rgb(16 22 28 / 0.8);
		color: rgb(233 226 211 / 0.85);
		font-family: var(--font-display);
		font-size: 1.1875rem;
		font-weight: 700;
		text-align: start;
		transform: skewX(-7deg);
	}

	.step.done {
		background: rgb(16 22 28 / 0.5);
		color: rgb(233 226 211 / 0.6);
	}

	.step[aria-current] {
		background: var(--blood);
		color: #fff;
		box-shadow: 0 0 0 2px var(--bone);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.25rem;
	}

	.stage {
		display: grid;
		grid-area: stage;
		grid-template-rows: auto minmax(0, 1fr) auto;
		gap: 0.9rem;
		min-height: 0;
		padding: 1.1rem 1.4rem 1.2rem;
		border-radius: 0.5rem;
		background: rgb(10 14 18 / 0.86);
		box-shadow: 0 18px 50px rgb(0 0 0 / 0.45);
	}

	.count {
		color: rgb(233 226 211 / 0.7);
	}

	.stage h1 {
		font-size: clamp(2.25rem, 4vw, 3.5rem);
		font-weight: 900;
		line-height: 0.92;
		text-transform: uppercase;
	}

	.work {
		display: grid;
		align-content: start;
		gap: 1rem;
		min-height: 0;
		margin-inline: -0.35rem;
		padding: 0.35rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	/* The script: ink on the same paper as the cards. */
	.say {
		display: grid;
		gap: 0.6rem;
		padding: 0.9rem 1.25rem 1.1rem;
		border-left: 6px solid var(--blood);
		border-radius: 0.3rem;
		background: #efe7d6;
		color: #14171a;
		font-size: clamp(1.25rem, 1.9vw, 1.6rem);
		font-weight: 500;
		line-height: 1.38;
	}

	.say h2 {
		color: #a3141b;
		font-family: var(--font-body);
		font-size: 0.9375rem;
		font-weight: 700;
	}

	.say.long {
		font-size: 1.125rem;
	}

	.aside {
		max-width: 65ch;
		color: rgb(233 226 211 / 0.88);
	}

	.verdict {
		padding: 0.6rem 1rem;
		border-radius: 0.3rem;
		background: #23569c;
		color: #fff;
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 800;
	}

	.verdict.corrupt {
		background: #a3141b;
	}

	.deeds {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.deed {
		display: grid;
		align-content: start;
		justify-items: start;
		gap: 0.6rem;
		padding: 0.9rem 1rem 1rem;
		border-radius: 0.35rem;
		background: rgb(179 24 31 / 0.2);
	}

	.deed.wide {
		grid-column: 1 / -1;
	}

	.deed.wide :global(.picker) {
		width: 100%;
	}

	.deed h3,
	.project h3 {
		font-size: 1.75rem;
		font-weight: 900;
		text-transform: uppercase;
	}

	.pair {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.project {
		display: grid;
		grid-template-columns: minmax(8rem, 13rem) minmax(0, 1fr);
		align-items: start;
		gap: 1.25rem;
	}

	.project img {
		width: 100%;
		height: auto;
		border-radius: 5%;
		transition: filter 300ms ease;
	}

	/* The people matter more than the card while the committee is chosen. */
	.choosing {
		grid-template-columns: 5.5rem minmax(0, 1fr);
	}

	.choosing > :global(.picker) {
		grid-column: 1 / -1;
	}

	.failed {
		filter: grayscale(1) brightness(0.7);
	}

	.detail {
		display: grid;
		justify-items: start;
		gap: 0.7rem;
	}

	.votes,
	details {
		width: 100%;
	}

	.votes {
		columns: 2 14rem;
		column-gap: 1.5rem;
	}

	.votes li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.35rem 0;
		border-bottom: 1px solid rgb(233 226 211 / 0.16);
		break-inside: avoid;
	}

	summary {
		padding-block: 0.6rem;
		text-decoration: underline;
		text-underline-offset: 4px;
		cursor: pointer;
	}

	.proxy {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.5rem;
		max-width: 30rem;
		padding-block: 0.25rem;
	}

	.stage footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 1rem;
	}

	.side {
		grid-area: side;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	/* Phones and small tablets: one view at a time, with the tabs under the thumb. */
	@media (max-width: 1023px) {
		.desk {
			grid-template-areas: 'hud' 'steps' 'main' 'tabs';
			grid-template-rows: auto auto minmax(0, 1fr) auto;
			grid-template-columns: minmax(0, 1fr);
			gap: 0.6rem;
		}

		.stage,
		.side {
			grid-area: main;
		}

		.tab.guide {
			display: block;
		}

		.desk[data-tab='guide'] .tab.players {
			background: rgb(24 32 39 / 0.92);
			color: inherit;
		}

		.desk[data-tab='guide'] .side,
		.desk:not([data-tab='guide']) :is(.stage, .steps) {
			display: none;
		}

		/* The steps become a thin track across the top. */
		.steps {
			display: flex;
			gap: 0.25rem;
		}

		.part {
			display: none;
		}

		.steps li {
			flex: 1;
		}

		.step {
			min-height: 1.5rem;
			padding: 0;
			font-size: 0;
		}

		.step .mark {
			display: none;
		}

		.step[aria-current] {
			box-shadow: 0 0 0 2px var(--bone);
		}

		.stage {
			padding: 0.8rem 0.9rem 0.9rem;
		}

		.deeds,
		.project {
			grid-template-columns: minmax(0, 1fr);
		}

		.project img {
			width: 7.5rem;
		}

		.stage footer {
			flex-direction: column;
			align-items: stretch;
			gap: 0.5rem;
		}
	}
</style>
