export type RoleType =
	| 'good-politician'
	| 'corrupt-politician'
	| 'lawyer'
	| 'ombudsperson'
	| 'coa'
	| 'citizen';

export type GamePhase = 'lobby' | 'role-reveal' | 'day' | 'night' | 'voting' | 'ended';

export type RoleAlignment = 'good' | 'corrupt' | 'neutral';

export interface Role {
	type: RoleType;
	name: string;
	description: string;
	abilities: string[];
	alignment: RoleAlignment;
}

export interface PlayerRole {
	participantId: string;
	participantName: string;
	role: Role;
}

export interface Participant {
	id: string;
	name: string;
	isAdmin: boolean;
	joinedAt: number;
	peerId?: string;
}

export interface GameState {
	phase: GamePhase;
	playerRoles: PlayerRole[];
	localRole: Role | null;
	round: number;
	isStarting: boolean;
	showRoleReveal: boolean;
	presidentId: string | null;
	showPresidentReveal: boolean;
	incomingMessage: AdminMessage | null;
}

export interface AdminMessage {
	from: string;
	to: string;
	toName: string;
	message: string;
	timestamp: number;
}
