import type { Participant, PlayerRole, AdminMessage } from '$shared/game';
export type { SpectatorEvent } from '$shared/game';

export type MessageType =
	| 'participant-join'
	| 'participant-leave'
	| 'participant-list'
	| 'sync-request'
	| 'ping'
	| 'pong'
	| 'game-start'
	| 'game-role-assignment'
	| 'you-were-kicked'
	| 'president-update'
	| 'admin-message'
	| 'project-selection-request'
	| 'project-selected'
	| 'committee-alert'
	| 'vote-request'
	| 'vote-submitted'
	| 'project-resolved'
	| 'project-phase-update'
	| 'tracker-update'
	| 'player-jailed'
	| 'night-action-request'
	| 'night-action-submitted'
	| 'coa-audit'
	| 'kaban-announcement'
	| 'win-condition-triggered'
	| 'year-advanced'
	| 'coa-silenced'
	| 'role-changed'
	| 'admin-transfer'
	| 'admin-transfer-notice'
	| 'state-sync'
	| 'spectator-sync'
	| 'spectator-event'
	| 'phase-banner'
	| 'intro-slide'
	| 'intro-countdown';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface YouWereKickedPayload {
	reason?: string;
}

export interface PeerMessage {
	type: MessageType;
	payload: unknown;
	timestamp: number;
}

export interface ParticipantJoinPayload {
	participant: Participant;
}

export interface ParticipantLeavePayload {
	participantId: string;
}

export interface ParticipantListPayload {
	participants: Participant[];
}

export interface GameStartPayload {
	roleAssignments: PlayerRole[];
}

export interface GameRoleAssignmentPayload {
	role: PlayerRole;
}

export interface PresidentUpdatePayload {
	presidentId: string | null;
}

export interface AdminMessagePayload {
	message: AdminMessage;
}
