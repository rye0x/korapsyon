import type { Participant, PlayerRole, AdminMessage, RoleType, RoleAlignment } from '$lib/types/game';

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

export type SpectatorEvent =
	| { type: 'political-move'; message: string }
	| { type: 'governance'; message: string }
	| { type: 'decision'; message: string }
	| { type: 'project-outcome'; projectName: string; result: 'success' | 'failure'; cost: number; kickback: number; votes: Array<{ name: string; vote: 'support' | 'oppose' }> }
	| { type: 'crisis'; message: string }
	| { type: 'protection'; message: string }
	| { type: 'phase-banner'; phase: 'day' | 'night'; year: number }
	| { type: 'year-banner'; year: number }
	| {
			type: 'intro-slide';
			roleType: RoleType;
			roleName: string;
			alignment: RoleAlignment;
			teamLabel: string;
			players: string[];
	  }
	| { type: 'countdown'; count: 3 | 2 | 1 }
	| { type: 'discussion-open' }
	| { type: 'kaban-collection'; activeCount: number };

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
