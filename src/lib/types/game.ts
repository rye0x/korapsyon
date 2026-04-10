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
	project: ProjectState;
}

export interface AdminMessage {
	from: string;
	to: string;
	toName: string;
	message: string;
	timestamp: number;
}

// --- Project System ---

export type ProjectSize = 'small' | 'large';

export interface ProjectCard {
	id: string;
	name: string;
	size: ProjectSize;
	cost: number; // also equals value added to Approved Public Spending
	kickback: number;
	committeeSize: 1 | 3 | 5 | 7;
}

export type VoteChoice = 'support' | 'oppose';

export interface CommitteeVote {
	participantId: string;
	participantName: string;
	vote: VoteChoice;
}

export type ProjectPhase =
	| 'idle' // no project in progress
	| 'president-selecting' // president choosing between small/large
	| 'committee-selection' // admin selecting committee members
	| 'committee-alerted' // committee members see the project, waiting for admin to start vote
	| 'voting' // committee members casting votes
	| 'resolved'; // result shown

export interface ProjectState {
	phase: ProjectPhase;
	smallProject: ProjectCard | null;
	largeProject: ProjectCard | null;
	selectedProject: ProjectCard | null;
	committeeIds: string[];
	votes: CommitteeVote[];
	result: 'success' | 'failure' | null;
}
