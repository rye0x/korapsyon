<script lang="ts">
	import type { VoteChoice } from '$lib/types/game';
	import { gameStore } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { projectArt } from '$lib/card-art';
	import { playSelect } from '$lib/sounds';
	import * as Dialog from '$lib/components/ui/dialog';
	import HoldCard from './HoldCard.svelte';
	import PlayerPlate from './PlayerPlate.svelte';

	interface Props {
		/** This player already voted on the current project. */
		hasVoted: boolean;
		/** Something new is in the private file. */
		fileNews: boolean;
		onVote: (vote: VoteChoice) => void;
		onChooseProject: () => void;
		onOpenFile: () => void;
		onCardSeen: () => void;
	}

	let { hasVoted, fileNews, onVote, onChooseProject, onOpenFile, onCardSeen }: Props = $props();

	let showPlayers = $state(false);

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const role = $derived(gameStore.localRole);
	const project = $derived(gameStore.project);
	const mine = $derived(gameStore.playerStates[localId]);
	const isPresident = $derived(gameStore.presidentId != null && gameStore.presidentId === localId);
	const isOnCommittee = $derived(project.committeeIds.includes(localId));
	const isOut = $derived(mine?.status === 'suspended' || mine?.status === 'eliminated');
	const isVoting = $derived(project.phase === 'voting' && isOnCommittee && !hasVoted && !isOut);

	const table = $derived(roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator));

	/**
	 * What is happening now, in one headline and one line. Nothing here depends on the
	 * secret role: a neighbour can read this screen.
	 */
	const now = $derived.by((): { title: string; text: string } => {
		const name = project.selectedProject?.name ?? 'the project';
		if (mine?.status === 'eliminated')
			return {
				title: "You're out",
				text: 'You can no longer speak, vote or act. Stay and watch how it ends.'
			};
		if (mine?.status === 'suspended') {
			const years = mine.jailYearsRemaining;
			return {
				title: "You're in jail",
				text: `${years} ${years === 1 ? 'year' : 'years'} left. Until then you cannot speak, vote or act.`
			};
		}
		if (gameStore.phase === 'role-reveal')
			return { title: 'Look at your card', text: 'Hold it to turn it over. Keep it to yourself.' };
		switch (project.phase) {
			case 'president-selecting':
				return isPresident
					? {
							title: 'Choose a project',
							text: 'You are the President. The table is waiting for you.'
						}
					: { title: 'The President is choosing', text: 'A project is about to be proposed.' };
			case 'committee-selection':
				return { title: name, text: 'The President is choosing the committee.' };
			case 'committee-alerted':
				return isOnCommittee
					? { title: 'You are on the committee', text: `Voting on ${name} starts soon.` }
					: { title: name, text: 'The committee is set. Voting starts soon.' };
			case 'voting':
				if (isVoting)
					return { title: 'Cast your vote', text: `${name}. One oppose vote stops it.` };
				return { title: isOnCommittee ? 'Your vote is in' : 'The committee is voting', text: name };
			case 'resolved':
				return project.result === 'success'
					? { title: 'Project passed', text: name }
					: { title: 'Project failed', text: name };
		}
		if (gameStore.phase === 'night')
			return {
				title: 'Close your eyes',
				text: 'Open them only when the moderator calls your role.'
			};
		if (!gameStore.presidentId)
			return { title: 'Elect a President', text: 'Talk it over, then vote around the table.' };
		return {
			title: 'Talk it over',
			text: `${isPresident ? 'You are' : `${gameStore.presidentName} is`} the President.`
		};
	});

	const showsProject = $derived(
		project.selectedProject !== null && ['voting', 'resolved'].includes(project.phase) && !isOut
	);
</script>

<div class="table">
	<header class="now" role="status">
		<h1
			class:passed={project.phase === 'resolved' && project.result === 'success'}
			class:failed={project.phase === 'resolved' && project.result === 'failure'}
		>
			{now.title}
		</h1>
		<p>{now.text}</p>
		{#if project.phase === 'president-selecting' && isPresident && !isOut}
			<button type="button" class="big-action" onclick={onChooseProject}>See the projects</button>
		{/if}
	</header>

	<div class="middle">
		{#if showsProject && project.selectedProject}
			<img
				class="project"
				class:stopped={project.result === 'failure'}
				src={projectArt(project.selectedProject.name)?.image}
				alt="{project.selectedProject.name}. Cost {project.selectedProject.cost}, kickback {project
					.selectedProject.kickback}."
				width="900"
				height="1260"
			/>
		{:else if role}
			<HoldCard {role} onSeen={onCardSeen} />
		{/if}
	</div>

	{#if isVoting}
		<div class="ballot">
			<button type="button" class="vote support" onclick={() => (playSelect(), onVote('support'))}
				>Support</button
			>
			<button type="button" class="vote oppose" onclick={() => (playSelect(), onVote('oppose'))}
				>Oppose</button
			>
		</div>
	{:else}
		<nav class="drawer" aria-label="My table">
			<button type="button" onclick={() => (showPlayers = true)}>Players</button>
			<button type="button" onclick={onOpenFile}>
				My file{#if fileNews}<span class="dot"></span><span class="sr-only">, something new</span
					>{/if}
			</button>
		</nav>
	{/if}
</div>

<Dialog.Root bind:open={showPlayers}>
	<Dialog.Content>
		<Dialog.Title class="text-4xl font-black uppercase">{table.length} players</Dialog.Title>
		<Dialog.Description class="sr-only">Everyone at the table</Dialog.Description>
		<ul class="players">
			{#each table as person (person.id)}
				{@const seat = gameStore.playerStates[person.id]}
				<li>
					<PlayerPlate
						name={person.id === localId ? `${person.name} (you)` : person.name}
						state={person.online === false ? 'offline' : (seat?.status ?? 'active')}
						note={person.online === false
							? 'Reconnecting…'
							: seat?.status === 'eliminated'
								? 'Out of the game'
								: seat?.status === 'suspended'
									? 'In jail'
									: person.id === gameStore.presidentId
										? 'President'
										: seat?.strikes
											? 'One strike'
											: undefined}
					/>
				</li>
			{/each}
		</ul>
	</Dialog.Content>
</Dialog.Root>

<style>
	/* One screen, no scrolling: what is happening, your card, and two buttons. */
	.table {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		gap: clamp(0.75rem, 2.5svh, 1.5rem);
		width: min(100%, 34rem);
		height: 100%;
		min-height: 0;
		margin-inline: auto;
	}

	.now {
		display: grid;
		justify-items: center;
		gap: 0.5rem;
		text-align: center;
	}

	h1 {
		font-size: clamp(2.5rem, 11.5vw, 4rem);
		font-weight: 900;
		line-height: 0.92;
		text-transform: uppercase;
		text-shadow: 0 2px 20px rgb(0 0 0 / 0.6);
	}

	h1.passed {
		color: var(--good);
	}

	h1.failed {
		color: var(--corrupt);
	}

	.now p {
		font-size: 1.125rem;
		text-wrap: balance;
	}

	.now .big-action {
		margin-top: 0.4rem;
	}

	.middle {
		display: grid;
		justify-items: center;
		min-height: 0;
	}

	.project {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
		filter: drop-shadow(0 16px 28px rgb(0 0 0 / 0.6));
	}

	.project.stopped {
		filter: grayscale(1) brightness(0.7);
	}

	.ballot,
	.drawer {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		padding-inline: 0.35rem;
	}

	.vote {
		min-height: 5.5rem;
		border-radius: 0.35rem;
		color: #fff;
		font-family: var(--font-display);
		font-size: 2.25rem;
		font-weight: 900;
		text-transform: uppercase;
		transform: skewX(-7deg);
		transition: transform 160ms var(--ease-out-strong);
	}

	.support {
		background: linear-gradient(160deg, #3a6fb8, #163a70);
	}

	.oppose {
		background: linear-gradient(160deg, #c41a22, #5e070c);
	}

	.drawer button {
		position: relative;
		min-height: 3.5rem;
		border-radius: 0.35rem;
		background: rgb(24 32 39 / 0.94);
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 800;
		transform: skewX(-7deg);
		transition: transform 160ms var(--ease-out-strong);
	}

	.vote:active,
	.drawer button:active {
		transform: skewX(-7deg) scale(0.96);
	}

	.dot {
		position: absolute;
		top: 0.6rem;
		right: 0.8rem;
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
		background: #ff5a5f;
	}

	.players {
		display: grid;
		gap: 0.4rem;
	}
</style>
