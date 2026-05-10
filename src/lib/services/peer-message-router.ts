import type { Participant, PlayerRole, AdminMessage, RoleType, RoleAlignment } from '$lib/types/game';
import type {
	PeerMessage,
	SpectatorEvent,
	YouWereKickedPayload,
	ParticipantJoinPayload,
	ParticipantLeavePayload,
	ParticipantListPayload,
	GameStartPayload,
	GameRoleAssignmentPayload,
	PresidentUpdatePayload,
	AdminMessagePayload
} from './peer-types';

export interface MessageHandlers {
	onParticipantJoin?: ((participant: Participant) => void) | null;
	onParticipantLeave?: ((participantId: string) => void) | null;
	onParticipantListReceived?: ((participants: Participant[]) => void) | null;
	onGameStart?: ((roleAssignments: PlayerRole[]) => void) | null;
	onGameRoleAssignment?: ((role: PlayerRole) => void) | null;
	onKicked?: ((payload: YouWereKickedPayload) => void) | null;
	onPresidentUpdate?: ((presidentId: string | null) => void) | null;
	onAdminMessage?: ((message: AdminMessage) => void) | null;
	onProjectSelectionRequest?: ((payload: { smallProject: unknown; largeProject: unknown }) => void) | null;
	onProjectSelected?: ((payload: { project: unknown }) => void) | null;
	onCommitteeAlert?: ((payload: { project: unknown; committeeIds: string[] }) => void) | null;
	onVoteRequest?: ((payload: { project: unknown }) => void) | null;
	onVoteSubmitted?: ((payload: { participantId: string; participantName: string; vote: string }) => void) | null;
	onProjectResolved?: ((payload: { project: unknown; result: string; votes: unknown[] }) => void) | null;
	onProjectPhaseUpdate?: ((payload: { phase: string }) => void) | null;
	onTrackerUpdate?: ((payload: unknown) => void) | null;
	onPlayerJailed?: ((payload: unknown) => void) | null;
	onNightActionRequest?: ((payload: unknown) => void) | null;
	onNightActionSubmitted?: ((payload: unknown) => void) | null;
	onCoaAudit?: ((payload: unknown) => void) | null;
	onKabanAnnouncement?: ((payload: unknown) => void) | null;
	onWinConditionTriggered?: ((payload: unknown) => void) | null;
	onYearAdvanced?: ((payload: unknown) => void) | null;
	onCoaSilenced?: ((payload: unknown) => void) | null;
	onRoleChanged?: ((payload: unknown) => void) | null;
	onAdminTransfer?: ((payload: unknown) => void) | null;
	onAdminTransferNotice?: ((payload: unknown) => void) | null;
	onStateSync?: ((payload: unknown) => void) | null;
	onSpectatorSync?: ((payload: unknown) => void) | null;
	onSpectatorEvent?: ((event: SpectatorEvent) => void) | null;
	onPhaseBanner?: ((payload: { phase: 'day' | 'night'; year: number }) => void) | null;
	onIntroSlide?: ((payload: { roleType: RoleType; roleName: string; alignment: RoleAlignment; teamLabel: string; players: string[] }) => void) | null;
	onIntroCountdown?: ((payload: { count: number }) => void) | null;
}

/** Routes a PeerMessage to its handler. Caller handles connection-bound cases
 *  (ping/pong/sync-request) before invoking this. */
export function routeMessage(message: PeerMessage, h: MessageHandlers): void {
	switch (message.type) {
		case 'participant-join': {
			const payload = message.payload as ParticipantJoinPayload;
			h.onParticipantJoin?.(payload.participant);
			break;
		}
		case 'participant-leave': {
			const payload = message.payload as ParticipantLeavePayload;
			h.onParticipantLeave?.(payload.participantId);
			break;
		}
		case 'participant-list': {
			const payload = message.payload as ParticipantListPayload;
			h.onParticipantListReceived?.(payload.participants);
			break;
		}
		case 'game-start': {
			const payload = message.payload as GameStartPayload;
			h.onGameStart?.(payload.roleAssignments);
			break;
		}
		case 'game-role-assignment': {
			const payload = message.payload as GameRoleAssignmentPayload;
			h.onGameRoleAssignment?.(payload.role);
			break;
		}
		case 'you-were-kicked': {
			h.onKicked?.(message.payload as YouWereKickedPayload);
			break;
		}
		case 'president-update': {
			const payload = message.payload as PresidentUpdatePayload;
			h.onPresidentUpdate?.(payload.presidentId);
			break;
		}
		case 'admin-message': {
			const payload = message.payload as AdminMessagePayload;
			h.onAdminMessage?.(payload.message);
			break;
		}
		case 'project-selection-request':
			h.onProjectSelectionRequest?.(message.payload as { smallProject: unknown; largeProject: unknown });
			break;
		case 'project-selected':
			h.onProjectSelected?.(message.payload as { project: unknown });
			break;
		case 'committee-alert':
			h.onCommitteeAlert?.(message.payload as { project: unknown; committeeIds: string[] });
			break;
		case 'vote-request':
			h.onVoteRequest?.(message.payload as { project: unknown });
			break;
		case 'vote-submitted':
			h.onVoteSubmitted?.(message.payload as { participantId: string; participantName: string; vote: string });
			break;
		case 'project-resolved':
			h.onProjectResolved?.(message.payload as { project: unknown; result: string; votes: unknown[] });
			break;
		case 'project-phase-update':
			h.onProjectPhaseUpdate?.(message.payload as { phase: string });
			break;
		case 'tracker-update':
			h.onTrackerUpdate?.(message.payload);
			break;
		case 'player-jailed':
			h.onPlayerJailed?.(message.payload);
			break;
		case 'night-action-request':
			h.onNightActionRequest?.(message.payload);
			break;
		case 'night-action-submitted':
			h.onNightActionSubmitted?.(message.payload);
			break;
		case 'coa-audit':
			h.onCoaAudit?.(message.payload);
			break;
		case 'kaban-announcement':
			h.onKabanAnnouncement?.(message.payload);
			break;
		case 'win-condition-triggered':
			h.onWinConditionTriggered?.(message.payload);
			break;
		case 'year-advanced':
			h.onYearAdvanced?.(message.payload);
			break;
		case 'coa-silenced':
			h.onCoaSilenced?.(message.payload);
			break;
		case 'role-changed':
			h.onRoleChanged?.(message.payload);
			break;
		case 'admin-transfer':
			h.onAdminTransfer?.(message.payload);
			break;
		case 'admin-transfer-notice':
			h.onAdminTransferNotice?.(message.payload);
			break;
		case 'state-sync':
			h.onStateSync?.(message.payload);
			break;
		case 'spectator-sync':
			h.onSpectatorSync?.(message.payload);
			break;
		case 'spectator-event':
			h.onSpectatorEvent?.(message.payload as SpectatorEvent);
			break;
		case 'phase-banner':
			h.onPhaseBanner?.(message.payload as { phase: 'day' | 'night'; year: number });
			break;
		case 'intro-slide':
			h.onIntroSlide?.(message.payload as { roleType: RoleType; roleName: string; alignment: RoleAlignment; teamLabel: string; players: string[] });
			break;
		case 'intro-countdown':
			h.onIntroCountdown?.(message.payload as { count: number });
			break;
	}
}
