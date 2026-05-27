/**
 * Project flow — Phase 2: server-authoritative.
 *
 * All state mutations come from server broadcasts (handled in routes/room/[code]).
 * Admin actions go through wsClient.sendGameCommand(...). Players selectProject /
 * submit votes via sendGameCommand too. This file exposes:
 *   - admin-side action helpers (send-only)
 *   - receive-* hooks the route uses to mirror server state into local store
 */
import type {
	GameState,
	ProjectCard,
	ProjectPhase,
	CommitteeVote,
	VoteChoice,
	WinResult
} from '$lib/types/game';
import { DEFAULT_PROJECT_STATE } from './game-data';
import { wsClient } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';
import type { SpectatorEvent } from '$lib/services/peer-types';

export interface ProjectDeps {
	saveGameSession: () => void;
	broadcastTrackerUpdate: () => void;
	triggerWinIfMet: () => WinResult | null;
	emitSpectator: (event: SpectatorEvent) => void;
}

export function createProjectActions(state: GameState, _deps: ProjectDeps) {
	function initiateProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		wsClient.sendGameCommand({ kind: 'admin-initiate-project' });
		return true;
	}

	function undoProjectSelection(): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-undo-project-selection' });
		return true;
	}

	function resendProjectSelection(): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-resend-project-selection' });
		return true;
	}

	function receiveProjectSelectionRequest(smallProject: ProjectCard, largeProject: ProjectCard): void {
		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject,
			largeProject
		};
	}

	function selectProject(projectId: string): void {
		// Players send this — server validates that they're the president.
		wsClient.sendGameCommand({ kind: 'player-select-project', projectId });
	}

	function receiveProjectSelected(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'committee-selection';
	}

	function setCommittee(memberIds: string[]): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-set-committee', memberIds });
		return true;
	}

	function receiveCommitteeAlert(project: ProjectCard, committeeIds: string[]): void {
		state.project.selectedProject = project;
		state.project.committeeIds = committeeIds;
		state.project.phase = 'committee-alerted';
	}

	function initiateVoting(): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-initiate-voting' });
		return true;
	}

	function receiveVoteRequest(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'voting';
	}

	function submitVote(vote: VoteChoice): void {
		wsClient.sendGameCommand({ kind: 'player-submit-vote', vote });
	}

	/** Admin casts a committee member's vote on their behalf (fallback for a
	 *  player who can't vote due to technical difficulties). */
	function adminCastVote(participantId: string, vote: VoteChoice): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-cast-vote', participantId, vote });
		return true;
	}

	function receiveVoteSubmitted(vote: CommitteeVote): void {
		if (!state.project.committeeIds.includes(vote.participantId)) return;
		if (state.project.votes.find((v) => v.participantId === vote.participantId)) return;
		state.project.votes = [...state.project.votes, vote];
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
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-reset-project' });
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
		adminCastVote,
		receiveVoteSubmitted,
		receiveProjectResolved,
		receiveProjectPhaseUpdate,
		resetProject
	};
}
