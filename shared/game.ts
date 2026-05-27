/**
 * Game domain — types, constants, helpers. Shared between client and server.
 * The server is the authoritative owner of GameState; the client mirrors it
 * for rendering.
 */

// =============================================================================
// Types
// =============================================================================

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
	/** Live connection presence. `false` means the socket dropped (refresh,
	 *  phone lock, network blip) but the seat is being held for reclaim — the
	 *  participant is NOT removed. `undefined` is treated as online. */
	online?: boolean;
}

export interface GameEvent {
	year: number;
	timestamp: number;
	message: string;
	category: 'steal' | 'ability' | 'project' | 'jail' | 'year' | 'win';
}

export type PlayerStatus = 'active' | 'suspended' | 'eliminated';

export interface PlayerGameState {
	participantId: string;
	status: PlayerStatus;
	strikes: number;
	jailYearsRemaining: number;
}

export interface Trackers {
	publicSpending: number;
	publicSpendingTarget: number;
	corruptionFund: number;
	corruptionFundTarget: number;
	kabanNgBayan: number;
	year: number;
}

export interface AuditEntry {
	year: number;
	projectName: string;
	kickbackOccurred: boolean;
}

export interface CoaReport {
	year: number;
	projectName: string;
	kickbackOccurred: boolean;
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
	trackers: Trackers;
	playerStates: Record<string, PlayerGameState>;
	audits: AuditEntry[];
	coaInbox: CoaReport[];
	stealThisYear: number;
	coaSilencedThisYear: boolean;
	lawyerProtectedId: string | null;
	gameLog: GameEvent[];
	winCondition: WinResult | null;
	showNightAction: boolean;
	showCoaInbox: boolean;
	cinematicOverlay: CinematicOverlay | null;
	/** Snapshot of the most recently resolved project, captured at resolution
	 *  time. The COA audit reads this so it always reports on the correct project
	 *  even after the live `project` state is reset or a new year begins. */
	lastResolvedAudit?: { year: number; projectName: string; kickbackOccurred: boolean } | null;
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

export type ProjectSize = 'small' | 'large';

export interface ProjectCard {
	id: string;
	name: string;
	size: ProjectSize;
	cost: number;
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
	| 'idle'
	| 'president-selecting'
	| 'committee-selection'
	| 'committee-alerted'
	| 'voting'
	| 'resolved';

export interface ProjectState {
	phase: ProjectPhase;
	smallProject: ProjectCard | null;
	largeProject: ProjectCard | null;
	selectedProject: ProjectCard | null;
	committeeIds: string[];
	votes: CommitteeVote[];
	result: 'success' | 'failure' | null;
}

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

// =============================================================================
// Spectator events
// =============================================================================

export type SpectatorEvent =
	| { type: 'political-move'; message: string }
	| { type: 'governance'; message: string }
	| { type: 'decision'; message: string }
	| {
			type: 'project-outcome';
			projectName: string;
			result: 'success' | 'failure';
			cost: number;
			kickback: number;
			votes: Array<{ name: string; vote: 'support' | 'oppose' }>;
	  }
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

// =============================================================================
// Balance + math
// =============================================================================

export const BALANCE = {
	SILENCE_COA_COST: 3,
	JAIL_SUSPENSION_YEARS: 3,
	PUBLIC_SPENDING_TARGET_PER_PLAYER: 24 / 13,
	CORRUPTION_FUND_TARGET_PER_PLAYER: 20 / 13
} as const;

/** The fixed role distribution for a given player count: the 8 special roles
 *  plus the remaining seats as citizens. Single source of truth for both the
 *  random generator and the admin-pick validator/lobby tally. */
export function getRoleDistribution(playerCount: number): Record<RoleType, number> {
	return {
		'good-politician': 2,
		'corrupt-politician': 3,
		lawyer: 1,
		ombudsperson: 1,
		coa: 1,
		citizen: Math.max(0, playerCount - FIXED_ROLES_COUNT)
	};
}

export function computeTargets(playerCount: number): {
	publicSpendingTarget: number;
	corruptionFundTarget: number;
} {
	return {
		publicSpendingTarget: Math.round(BALANCE.PUBLIC_SPENDING_TARGET_PER_PLAYER * playerCount),
		corruptionFundTarget: Math.round(BALANCE.CORRUPTION_FUND_TARGET_PER_PLAYER * playerCount)
	};
}

export function computeAbilityCosts(publicSpendingTarget: number, corruptionFundTarget: number) {
	return {
		HITMAN_COST: Math.ceil(corruptionFundTarget / 2),
		AUTO_JAIL_COST: Math.ceil(publicSpendingTarget / 2)
	};
}

// =============================================================================
// Constants
// =============================================================================

export const MIN_PLAYERS = 13;
export const MAX_PLAYERS = 16;
export const FIXED_ROLES_COUNT = 8;

export const DEFAULT_PROJECT_STATE: ProjectState = {
	phase: 'idle',
	smallProject: null,
	largeProject: null,
	selectedProject: null,
	committeeIds: [],
	votes: [],
	result: null
};

export const DEFAULT_TRACKERS: Trackers = {
	publicSpending: 0,
	publicSpendingTarget: 24,
	corruptionFund: 0,
	corruptionFundTarget: 20,
	kabanNgBayan: 0,
	year: 1
};

export const ROLES: Record<RoleType, Role> = {
	'good-politician': {
		type: 'good-politician',
		name: 'Good Politician',
		description:
			'You are a Good Politician. Your involvement in projects increases the Public Spending Threshold, helping the town reach its goal. You can be elected President and serve on project committees. You can also trigger Auto Jail on suspected corrupt players.',
		abilities: [
			`Auto Jail — Costs half of your Public Spending goal. Forces a jail vote on a target`,
			'Good Projects — Involvement in projects increases the Public Spending Threshold',
			'May be elected President; may serve on project committees',
			'Vote in jail votes (2 votes if you are President)',
			'President is the only one who can see the selected committee (not open to public)'
		],
		alignment: 'good'
	},
	'corrupt-politician': {
		type: 'corrupt-politician',
		name: 'Corrupt Politician',
		description:
			'You are a Corrupt Politician. You steal from the Kaban ng Bayan and take kickbacks into the Corruption Fund while avoiding jail.',
		abilities: [
			`Nakaw — During the Night phase all free Corrupt Politicians must unanimously agree to steal. If everyone approves, the group steals 1 per free Corrupt from the Kaban ng Bayan into the Corruption Fund. A single "No" cancels the heist for that year`,
			`Suhol — Costs ${BALANCE.SILENCE_COA_COST} from Corruption Fund. COA still receives their audit but cannot speak during Discussion that round`,
			`Tokhang — Costs half of your Corruption Fund goal. Permanently eliminate a player (Lawyer Save may block)`,
			'At setup: open eyes and identify other Corrupt Politicians',
			'On a successful project committee, the kickback is added to the Corruption Fund automatically'
		],
		alignment: 'corrupt'
	},
	lawyer: {
		type: 'lawyer',
		name: 'Lawyer',
		description:
			'You are the Lawyer. You can protect players from being jailed and save players from being eliminated. Your protection abilities are crucial for keeping key players in the game.',
		abilities: [
			'Protect — Choose a player to protect from jailing this round (free, 1×/Year)',
			'Save — Choose a player to save from Tokhang elimination (free, 1×/game)',
			'You may protect yourself',
			'When triggered, moderator announces that jailing/elimination was blocked'
		],
		alignment: 'good'
	},
	ombudsperson: {
		type: 'ombudsperson',
		name: 'Ombudsperson',
		description:
			'Investigate alignments privately. You may freely choose to reveal what you learned during Discussion if you wish.',
		abilities: [
			'Hidden Phase: investigate one player — moderator privately reveals Good-aligned or Bad-aligned (for you only; result expires end of Year)',
			'You may freely reveal your investigation during Discussion if you choose — doing so exposes you as Ombudsperson'
		],
		alignment: 'good'
	},
	coa: {
		type: 'coa',
		name: 'COA (Commission on Audit)',
		description:
			'You are the COA. Each year you privately learn whether a kickback occurred on the last project. Use this information wisely during Discussion to expose corruption.',
		abilities: [
			'Each year you receive an audit report showing whether a kickback occurred on the last project',
			`Suhol — Corrupt Politicians may pay ${BALANCE.SILENCE_COA_COST} from the Corruption Fund to silence you. You still receive the audit, but you cannot speak during Discussion that round`
		],
		alignment: 'good'
	},
	citizen: {
		type: 'citizen',
		name: 'Citizen',
		description:
			'Good-aligned with no special abilities. You vote in jail votes and join Discussion. You are the bulk of the committee pool that lets Corrupt Politicians hide in larger committees.',
		abilities: [
			'Vote in jail votes and participate in Discussion',
			'No Hidden Phase powers',
			'The numbers in committees that obscure who backed corrupt projects'
		],
		alignment: 'good'
	}
};

export const PRESIDENT_INFO = {
	name: 'President',
	description:
		'You have been elected President. You are the only one who can see the selected committee — this information is not open to the public. Use your power wisely to guide projects and protect the nation.',
	abilities: [
		'Only the President can see the selected project committee members',
		'Committee composition is hidden from all other players',
		'Your jail vote counts as 2 votes',
		'You may serve on project committees',
		'Good Politicians involved in projects increase the Public Spending Threshold'
	]
};

// =============================================================================
// Project deck
// =============================================================================

export const SMALL_PROJECTS: ProjectCard[] = [
	{ id: 's1', name: 'Barangay Health Kits', size: 'small', cost: 2, kickback: 2, committeeSize: 3 },
	{ id: 's2', name: 'Crop Insurance', size: 'small', cost: 3, kickback: 2, committeeSize: 1 },
	{ id: 's3', name: 'Digital Gadget Procurement', size: 'small', cost: 3, kickback: 2, committeeSize: 3 },
	{ id: 's4', name: 'Drainage System', size: 'small', cost: 2, kickback: 1, committeeSize: 3 },
	{ id: 's5', name: 'E-Library', size: 'small', cost: 3, kickback: 2, committeeSize: 1 },
	{ id: 's6', name: 'Farm Tools Distribution', size: 'small', cost: 2, kickback: 1, committeeSize: 1 },
	{ id: 's7', name: 'Fertilizer Subsidy', size: 'small', cost: 3, kickback: 2, committeeSize: 3 },
	{ id: 's8', name: 'Hospital Equipment Upgrade', size: 'small', cost: 3, kickback: 1, committeeSize: 1 },
	{ id: 's9', name: 'School Supplies Distribution', size: 'small', cost: 2, kickback: 1, committeeSize: 3 },
	{ id: 's10', name: 'Sidewalk Improvement', size: 'small', cost: 2, kickback: 1, committeeSize: 1 },
	{ id: 's11', name: 'Streetlight Installation', size: 'small', cost: 2, kickback: 2, committeeSize: 1 },
	{ id: 's12', name: 'Vaccination Drive', size: 'small', cost: 3, kickback: 1, committeeSize: 3 }
];

export const LARGE_PROJECTS: ProjectCard[] = [
	{ id: 'l1', name: 'Agricultural Modernization Program', size: 'large', cost: 5, kickback: 4, committeeSize: 7 },
	{ id: 'l2', name: 'Bridge Development', size: 'large', cost: 4, kickback: 4, committeeSize: 7 },
	{ id: 'l3', name: 'Emergency Response System', size: 'large', cost: 4, kickback: 3, committeeSize: 5 },
	{ id: 'l4', name: 'Farm-To-Market Roads', size: 'large', cost: 5, kickback: 4, committeeSize: 7 },
	{ id: 'l5', name: 'Flood Control System', size: 'large', cost: 6, kickback: 5, committeeSize: 7 },
	{ id: 'l6', name: 'National Irrigation System', size: 'large', cost: 4, kickback: 5, committeeSize: 7 },
	{ id: 'l7', name: 'Public Hospital Expansion', size: 'large', cost: 6, kickback: 5, committeeSize: 5 },
	{ id: 'l8', name: 'Railway Feasibility Study', size: 'large', cost: 4, kickback: 3, committeeSize: 5 },
	{ id: 'l9', name: 'Regional Medical Center', size: 'large', cost: 6, kickback: 4, committeeSize: 7 },
	{ id: 'l10', name: 'School Renovation', size: 'large', cost: 5, kickback: 3, committeeSize: 5 },
	{ id: 'l11', name: 'State University Dormitory', size: 'large', cost: 6, kickback: 3, committeeSize: 5 },
	{ id: 'l12', name: 'Teacher Training Program', size: 'large', cost: 5, kickback: 5, committeeSize: 5 }
];

// =============================================================================
// Helpers
// =============================================================================

export function shuffleArray<T>(array: T[]): T[] {
	const shuffled = [...array];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return shuffled;
}

export function randomPickOne<T>(arr: T[]): T {
	return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRoleAssignments(
	players: { id: string; name: string }[]
): PlayerRole[] {
	const rolePool: RoleType[] = [
		'good-politician',
		'good-politician',
		'corrupt-politician',
		'corrupt-politician',
		'corrupt-politician',
		'lawyer',
		'ombudsperson',
		'coa'
	];
	const citizenCount = players.length - FIXED_ROLES_COUNT;
	for (let i = 0; i < citizenCount; i++) rolePool.push('citizen');
	const shuffledRoles = shuffleArray(rolePool);
	const shuffledPlayers = shuffleArray(players);
	return shuffledPlayers.map((player, index) => ({
		participantId: player.id,
		participantName: player.name,
		role: ROLES[shuffledRoles[index]]
	}));
}

export function initPlayerStates(
	playerRoles: PlayerRole[]
): Record<string, PlayerGameState> {
	const states: Record<string, PlayerGameState> = {};
	for (const pr of playerRoles) {
		states[pr.participantId] = {
			participantId: pr.participantId,
			status: 'active',
			strikes: 0,
			jailYearsRemaining: 0
		};
	}
	return states;
}

export function checkWinConditions(state: GameState): WinResult | null {
	const goodPoliticians = state.playerRoles.filter((pr) => pr.role.type === 'good-politician');
	const eliminatedGood = goodPoliticians.filter(
		(pr) => state.playerStates[pr.participantId]?.status === 'eliminated'
	).length;

	const corruptPoliticians = state.playerRoles.filter(
		(pr) => pr.role.type === 'corrupt-politician'
	);
	const eliminatedCorrupt = corruptPoliticians.filter(
		(pr) => state.playerStates[pr.participantId]?.status === 'eliminated'
	).length;

	if (eliminatedCorrupt >= corruptPoliticians.length && corruptPoliticians.length > 0) {
		return { winner: 'good', reason: 'All Corrupt Politicians have been permanently eliminated.' };
	}
	if (state.trackers.publicSpending >= state.trackers.publicSpendingTarget) {
		return {
			winner: 'good',
			reason: `Public Spending reached ${state.trackers.publicSpending} / ${state.trackers.publicSpendingTarget}.`
		};
	}
	if (eliminatedGood >= goodPoliticians.length && goodPoliticians.length > 0) {
		return { winner: 'bad', reason: 'All Good Politicians have been permanently eliminated.' };
	}
	if (state.trackers.corruptionFund >= state.trackers.corruptionFundTarget) {
		return {
			winner: 'bad',
			reason: `Corruption Fund reached ${state.trackers.corruptionFund} / ${state.trackers.corruptionFundTarget}.`
		};
	}
	return null;
}
