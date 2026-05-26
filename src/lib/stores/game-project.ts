import type {
	GameState,
	ProjectCard,
	ProjectPhase,
	CommitteeVote,
	VoteChoice,
	WinResult,
	PlayerRole
} from '$lib/types/game';
import type { SpectatorEvent } from '$lib/services/peer-types';
import { DEFAULT_PROJECT_STATE } from './game-data';
import { SMALL_PROJECTS, LARGE_PROJECTS } from './project-data';
import { randomPickOne } from './game-helpers';
import { wsClient as peerService } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';

export interface ProjectDeps {
	saveGameSession: () => void;
	broadcastTrackerUpdate: () => void;
	triggerWinIfMet: () => WinResult | null;
	emitSpectator: (event: SpectatorEvent) => void;
}

function getActivePlayers(state: GameState): PlayerRole[] {
	return state.playerRoles.filter((pr) => {
		const ps = state.playerStates[pr.participantId];
		return !ps || ps.status === 'active';
	});
}

function effectiveCommitteeSize(state: GameState, card: ProjectCard): number {
	const activePlayers = getActivePlayers(state).length;
	const maxAllowed = Math.max(1, activePlayers - 1);
	return Math.min(card.committeeSize, maxAllowed);
}

export function createProjectActions(state: GameState, deps: ProjectDeps) {
	const { saveGameSession, broadcastTrackerUpdate, triggerWinIfMet, emitSpectator } = deps;

	function initiateProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		if (state.project.phase !== 'idle') return false;

		const activePlayers = getActivePlayers(state).length;
		const availableSmall = SMALL_PROJECTS.filter(
			(c) => c.committeeSize <= activePlayers - 1 || activePlayers <= 2
		);
		const availableLarge = LARGE_PROJECTS.filter((c) => c.committeeSize <= activePlayers - 1);

		const smallPool = availableSmall.length > 0 ? availableSmall : SMALL_PROJECTS;
		const largePool = availableLarge.length > 0 ? availableLarge : LARGE_PROJECTS;

		const small = randomPickOne(smallPool);
		const large = randomPickOne(largePool);

		const smallWithEffective = {
			...small,
			committeeSize: effectiveCommitteeSize(state, small) as 1 | 3 | 5 | 7
		};
		const largeWithEffective = {
			...large,
			committeeSize: effectiveCommitteeSize(state, large) as 1 | 3 | 5 | 7
		};

		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject: smallWithEffective,
			largeProject: largeWithEffective
		};
		saveGameSession();

		const president = roomStore.participants.find((p) => p.id === state.presidentId);
		if (!president?.peerId) return false;

		const conn = peerService.getConnection(president.peerId);
		if (!conn) return false;

		peerService.sendMessageToConn(conn, {
			type: 'project-selection-request',
			payload: { smallProject: smallWithEffective, largeProject: largeWithEffective },
			timestamp: Date.now()
		});

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'president-selecting' as ProjectPhase },
			timestamp: Date.now()
		});

		emitSpectator({ type: 'decision', message: 'Pinag-iisipan ng Pangulo kung anong proyekto ang isusulong… abangan natin saan papunta ang pondo.' });
		return true;
	}

	function undoProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		if (state.project.phase !== 'committee-selection' && state.project.phase !== 'committee-alerted')
			return false;
		if (!state.project.smallProject || !state.project.largeProject) return false;

		state.project.selectedProject = null;
		state.project.committeeIds = [];
		state.project.votes = [];
		state.project.result = null;
		state.project.phase = 'president-selecting';
		saveGameSession();

		const president = roomStore.participants.find((p) => p.id === state.presidentId);
		const conn = president?.peerId ? peerService.getConnection(president.peerId) : null;
		if (conn) {
			peerService.sendMessageToConn(conn, {
				type: 'project-selection-request',
				payload: {
					smallProject: state.project.smallProject,
					largeProject: state.project.largeProject
				},
				timestamp: Date.now()
			});
		}

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'president-selecting' as ProjectPhase },
			timestamp: Date.now()
		});

		emitSpectator({ type: 'decision', message: 'Binawi ng moderator ang pinili — magpapasya ulit ang Pangulo.' });
		return true;
	}

	function resendProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		if (state.project.phase !== 'president-selecting') return false;
		if (!state.project.smallProject || !state.project.largeProject) return false;

		const president = roomStore.participants.find((p) => p.id === state.presidentId);
		if (!president?.peerId) return false;

		const conn = peerService.getConnection(president.peerId);
		if (!conn) return false;

		peerService.sendMessageToConn(conn, {
			type: 'project-selection-request',
			payload: {
				smallProject: state.project.smallProject,
				largeProject: state.project.largeProject
			},
			timestamp: Date.now()
		});
		return true;
	}

	function receiveProjectSelectionRequest(smallProject: ProjectCard, largeProject: ProjectCard): void {
		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject,
			largeProject
		};
		saveGameSession();
	}

	function selectProject(projectId: string): void {
		const fromPool =
			SMALL_PROJECTS.find((p) => p.id === projectId) ??
			LARGE_PROJECTS.find((p) => p.id === projectId) ??
			null;

		if (!fromPool) return;

		const chosen: ProjectCard = {
			...fromPool,
			committeeSize: effectiveCommitteeSize(state, fromPool) as 1 | 3 | 5 | 7
		};

		state.project.selectedProject = chosen;
		state.project.phase = 'committee-selection';
		saveGameSession();

		peerService.broadcast({
			type: 'project-selected',
			payload: { project: chosen },
			timestamp: Date.now()
		});

		emitSpectator({ type: 'decision', message: `Napiling proyekto: ${chosen.name}. Tingnan natin kung talagang matatapos.` });
	}

	function receiveProjectSelected(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'committee-selection';
		saveGameSession();
	}

	function setCommittee(memberIds: string[]): boolean {
		if (!roomStore.isAdmin || !state.project.selectedProject) return false;
		const expected = state.project.selectedProject.committeeSize;
		if (memberIds.length !== expected) return false;

		state.project.committeeIds = memberIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();

		for (const memberId of memberIds) {
			const participant = roomStore.participants.find((p) => p.id === memberId);
			if (!participant?.peerId) continue;
			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;
			peerService.sendMessageToConn(conn, {
				type: 'committee-alert',
				payload: {
					project: state.project.selectedProject,
					committeeIds: memberIds
				},
				timestamp: Date.now()
			});
		}

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'committee-alerted' as ProjectPhase },
			timestamp: Date.now()
		});

		emitSpectator({ type: 'decision', message: `Naitatag na ang komite para sa ${state.project.selectedProject?.name}… sana magkaroon sila ng konsensiya.` });
		return true;
	}

	function receiveCommitteeAlert(project: ProjectCard, committeeIds: string[]): void {
		state.project.selectedProject = project;
		state.project.committeeIds = committeeIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();
	}

	function initiateVoting(): boolean {
		if (!roomStore.isAdmin || state.project.phase !== 'committee-alerted') return false;

		state.project.phase = 'voting';
		state.project.votes = [];
		saveGameSession();

		for (const memberId of state.project.committeeIds) {
			const participant = roomStore.participants.find((p) => p.id === memberId);
			if (!participant?.peerId) continue;
			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;
			peerService.sendMessageToConn(conn, {
				type: 'vote-request',
				payload: { project: state.project.selectedProject },
				timestamp: Date.now()
			});
		}

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'voting' as ProjectPhase },
			timestamp: Date.now()
		});

		emitSpectator({ type: 'decision', message: `Bumoboto na ang komite para sa ${state.project.selectedProject?.name ?? 'proyekto'}. Anong sasabihin nila ngayon?` });
		return true;
	}

	function receiveVoteRequest(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'voting';
		saveGameSession();
	}

	function submitVote(vote: VoteChoice): void {
		const localId = roomStore.localParticipant?.id;
		const localName = roomStore.localParticipant?.name;
		if (!localId || !localName) return;

		peerService.broadcast({
			type: 'vote-submitted',
			payload: { participantId: localId, participantName: localName, vote },
			timestamp: Date.now()
		});

		saveGameSession();
	}

	function resolveProject(): void {
		const project = state.project.selectedProject;
		if (!project) return;

		const supportCount = state.project.votes.filter((v) => v.vote === 'support').length;
		const needed = Math.ceil(project.committeeSize / 2);
		const result = supportCount >= needed ? 'success' : 'failure';

		state.project.result = result;
		state.project.phase = 'resolved';

		if (result === 'success') {
			const committeeGood = state.project.votes.filter((v) => {
				const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
				return pr?.role.type === 'good-politician';
			});
			if (committeeGood.length > 0) {
				state.trackers.publicSpending += project.cost;
			}

			const committeeCorrupt = state.project.votes.filter((v) => {
				const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
				return pr?.role.type === 'corrupt-politician';
			});
			if (committeeCorrupt.length > 0) {
				state.trackers.corruptionFund += project.kickback;
			}

			state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - project.cost);
		}

		saveGameSession();
		broadcastTrackerUpdate();
		triggerWinIfMet();

		peerService.broadcast({
			type: 'project-resolved',
			payload: { project, result, votes: state.project.votes },
			timestamp: Date.now()
		});

		emitSpectator({
			type: 'project-outcome',
			projectName: project.name,
			result,
			cost: project.cost,
			kickback: project.kickback,
			votes: state.project.votes.map((v) => ({ name: v.participantName, vote: v.vote }))
		});
		setTimeout(() => emitSpectator({ type: 'discussion-open' }), 6000);
	}

	function receiveVoteSubmitted(vote: CommitteeVote): void {
		if (!state.project.committeeIds.includes(vote.participantId)) return;
		if (state.project.votes.find((v) => v.participantId === vote.participantId)) return;

		state.project.votes = [...state.project.votes, vote];

		if (state.project.votes.length === state.project.committeeIds.length) {
			resolveProject();
		}
	}

	function receiveProjectResolved(
		project: ProjectCard,
		result: 'success' | 'failure',
		votes: CommitteeVote[]
	): void {
		state.project.selectedProject = project;
		state.project.result = result;
		state.project.votes = votes;
		state.project.phase = 'resolved';
		saveGameSession();
	}

	function receiveProjectPhaseUpdate(phase: ProjectPhase): void {
		if (phase === 'idle') {
			state.project = { ...DEFAULT_PROJECT_STATE };
		} else if (phase === 'president-selecting') {
			state.project.selectedProject = null;
			state.project.committeeIds = [];
			state.project.votes = [];
			state.project.result = null;
			state.project.phase = phase;
		} else {
			state.project.phase = phase;
		}
	}

	function resetProject(): void {
		state.project = { ...DEFAULT_PROJECT_STATE };
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'idle' as ProjectPhase },
			timestamp: Date.now()
		});
	}

	return {
		initiateProjectSelection,
		resendProjectSelection,
		undoProjectSelection,
		receiveProjectSelectionRequest,
		selectProject,
		receiveProjectSelected,
		setCommittee,
		receiveCommitteeAlert,
		initiateVoting,
		receiveVoteRequest,
		submitVote,
		receiveVoteSubmitted,
		receiveProjectResolved,
		receiveProjectPhaseUpdate,
		resetProject
	};
}
