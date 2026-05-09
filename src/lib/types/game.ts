export type RoleType =
	| 'good-politician'
	| 'corrupt-politician'
	| 'lawyer'
	| 'ombudsperson'
	| 'coa'
	| 'citizen';

export type GamePhase = 'lobby' | 'role-reveal' | 'day' | 'night' | 'voting' | 'ended';

export type CinematicOverlay =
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
	| { type: 'intro-countdown'; count: number };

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
	isSpectator?: boolean;
	joinedAt: number;
	peerId?: string;
}

export interface GameEvent {
	year: number;
	timestamp: number;
	message: string;
	category: 'steal' | 'ability' | 'project' | 'jail' | 'year' | 'win';
}

// --- Player in-game status ---

export type PlayerStatus = 'active' | 'suspended' | 'eliminated';

export interface PlayerGameState {
	participantId: string;
	status: PlayerStatus;
	strikes: number; // 0 | 1 | 2
	jailYearsRemaining: number; // 0 when active; 3 on first suspension
}

// --- Trackers ---

export interface Trackers {
	publicSpending: number; // Good's race — incremented on project success when a Good Politician is on committee
	publicSpendingTarget: number; // derived from player count (24 @ 13p)
	corruptionFund: number; // Bad's race — incremented by theft + kickbacks
	corruptionFundTarget: number; // derived from player count (20 @ 13p)
	kabanNgBayan: number; // treasury
	year: number;
}

// --- Audit system ---

export interface AuditEntry {
	year: number;
	projectName: string;
	kickbackOccurred: boolean;
}

// --- COA report sent to COA player ---

export interface CoaReport {
	year: number;
	projectName: string;
	kickbackOccurred: boolean;
	// If true, COA is muted this round — the audit is still accurate but they cannot speak during Discussion.
	silenced?: boolean;
}

export interface GameState {
	phase: GamePhase;
	playerRoles: PlayerRole[];
	localRole: Role | null;
	round: number;
	isStarting: boolean;
	showRoleReveal: boolean;
	presidentId: string | null;
	presidentTermStartYear: number | null;
	showPresidentReveal: boolean;
	incomingMessage: AdminMessage | null;
	project: ProjectState;
	// New fields
	trackers: Trackers;
	playerStates: Record<string, PlayerGameState>;
	audits: AuditEntry[]; // admin-only full audit log
	coaInbox: CoaReport[]; // what COA has received
	stealThisYear: number; // night phase steal amount (only applied if all free Corrupt agreed)
	coaSilencedThisYear: boolean; // Suhol (Silence COA): COA still sees the audit but cannot speak this round
	lawyerProtectedId: string | null; // reset each year; Tokhang on this player is blocked
	gameLog: GameEvent[]; // admin-visible chronological event log
	winCondition: WinResult | null;
	showNightAction: boolean; // for corrupt politicians
	showCoaInbox: boolean; // for COA
	cinematicOverlay: CinematicOverlay | null;
}

export interface WinResult {
	winner: 'good' | 'bad';
	reason: string;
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

// --- Admin transfer ---

export interface ExportedGameState {
	phase: GamePhase;
	playerRoles: PlayerRole[];
	round: number;
	presidentId: string | null;
	presidentTermStartYear: number | null;
	project: ProjectState;
	trackers: Trackers;
	playerStates: Record<string, PlayerGameState>;
	audits: AuditEntry[];
	stealThisYear: number;
	coaSilencedThisYear: boolean;
	lawyerProtectedId: string | null;
	gameLog: GameEvent[];
	winCondition: WinResult | null;
}

export interface AdminTransferPayload {
	roomCode: string;
	participants: Participant[];
	gameState: ExportedGameState;
	oldAdminParticipant: Participant;
}

// --- Balance constants (adjustable) ---

export const BALANCE = {
	// Static costs
	SILENCE_COA_COST: 3, // from corruptionFund
	JAIL_SUSPENSION_YEARS: 3,
	// Target scaling (canonical at 13 players)
	PUBLIC_SPENDING_TARGET_PER_PLAYER: 24 / 13,
	CORRUPTION_FUND_TARGET_PER_PLAYER: 20 / 13
} as const;

export function computeTargets(playerCount: number): { publicSpendingTarget: number; corruptionFundTarget: number } {
	return {
		publicSpendingTarget: Math.round(BALANCE.PUBLIC_SPENDING_TARGET_PER_PLAYER * playerCount),
		corruptionFundTarget: Math.round(BALANCE.CORRUPTION_FUND_TARGET_PER_PLAYER * playerCount)
	};
}

/** Dynamic ability costs: Hitman = ½ corruptionFundTarget, Auto Jail = ½ publicSpendingTarget */
export function computeAbilityCosts(publicSpendingTarget: number, corruptionFundTarget: number) {
	return {
		HITMAN_COST: Math.ceil(corruptionFundTarget / 2),
		AUTO_JAIL_COST: Math.ceil(publicSpendingTarget / 2)
	};
}
