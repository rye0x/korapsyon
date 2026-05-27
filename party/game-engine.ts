/**
 * Authoritative game engine. Owns and mutates the shared GameState.
 * All logic that previously lived on the admin's browser now lives here.
 *
 * Ported verbatim from server/src/game-engine.ts — only the `shared/` import
 * path changed (PartyKit bundles with esbuild, so no `.js` extension).
 */
import {
	BALANCE,
	DEFAULT_PROJECT_STATE,
	DEFAULT_TRACKERS,
	LARGE_PROJECTS,
	MAX_PLAYERS,
	MIN_PLAYERS,
	ROLES,
	SMALL_PROJECTS,
	checkWinConditions,
	computeAbilityCosts,
	computeTargets,
	generateRoleAssignments,
	initPlayerStates,
	randomPickOne,
	type AuditEntry,
	type CoaReport,
	type CommitteeVote,
	type GameEvent,
	type GamePhase,
	type GameState,
	type Participant,
	type PlayerGameState,
	type PlayerRole,
	type ProjectCard,
	type ProjectPhase,
	type Role,
	type RoleType,
	type SpectatorEvent,
	type VoteChoice,
	type WinResult
} from '../shared/game';

export { BALANCE, MIN_PLAYERS, MAX_PLAYERS };

export function createInitialGameState(): GameState {
	return {
		phase: 'lobby',
		playerRoles: [],
		localRole: null,
		round: 0,
		isStarting: false,
		showRoleReveal: false,
		presidentId: null,
		presidentTermStartYear: null,
		showPresidentReveal: false,
		incomingMessage: null,
		project: { ...DEFAULT_PROJECT_STATE },
		trackers: { ...DEFAULT_TRACKERS },
		playerStates: {},
		audits: [],
		coaInbox: [],
		stealThisYear: 0,
		coaSilencedThisYear: false,
		lawyerProtectedId: null,
		gameLog: [],
		winCondition: null,
		showNightAction: false,
		showCoaInbox: false,
		cinematicOverlay: null
	};
}

export function getActivePlayers(state: GameState): PlayerRole[] {
	return state.playerRoles.filter((pr) => {
		const ps = state.playerStates[pr.participantId];
		return !ps || ps.status === 'active';
	});
}

export function getFreeCorrupt(state: GameState): PlayerRole[] {
	return state.playerRoles.filter((pr) => {
		if (pr.role.type !== 'corrupt-politician') return false;
		const ps = state.playerStates[pr.participantId];
		return !ps || ps.status === 'active';
	});
}

export function effectiveCommitteeSize(state: GameState, card: ProjectCard): 1 | 3 | 5 | 7 {
	const activePlayers = getActivePlayers(state).length;
	const maxAllowed = Math.max(1, activePlayers - 1);
	return Math.min(card.committeeSize, maxAllowed) as 1 | 3 | 5 | 7;
}

// =============================================================================
// Game start
// =============================================================================

export interface StartGameResult {
	ok: boolean;
	error?: string;
	roleAssignments?: PlayerRole[];
}

export function startGame(state: GameState, players: Participant[]): StartGameResult {
	const playerCount = players.length;
	if (playerCount < MIN_PLAYERS) {
		return { ok: false, error: `Need at least ${MIN_PLAYERS} players (have ${playerCount}).` };
	}
	if (playerCount > MAX_PLAYERS) {
		return { ok: false, error: `Max ${MAX_PLAYERS} players (have ${playerCount}).` };
	}

	state.isStarting = true;
	const roleAssignments = generateRoleAssignments(
		players.map((p) => ({ id: p.id, name: p.name }))
	);
	const targets = computeTargets(playerCount);

	state.playerRoles = roleAssignments;
	state.phase = 'role-reveal';
	state.round = 1;
	state.presidentId = null;
	state.presidentTermStartYear = null;
	state.playerStates = initPlayerStates(roleAssignments);
	state.trackers = {
		publicSpending: 0,
		publicSpendingTarget: targets.publicSpendingTarget,
		corruptionFund: 0,
		corruptionFundTarget: targets.corruptionFundTarget,
		kabanNgBayan: playerCount,
		year: 1
	};
	state.audits = [];
	state.coaInbox = [];
	state.stealThisYear = 0;
	state.coaSilencedThisYear = false;
	state.lawyerProtectedId = null;
	state.gameLog = [];
	state.winCondition = null;
	state.isStarting = false;

	return { ok: true, roleAssignments };
}

// =============================================================================
// President
// =============================================================================

export function setPresident(state: GameState, participantId: string): void {
	if (state.project.phase !== 'idle') resetProject(state);
	state.presidentId = participantId;
	state.presidentTermStartYear = state.trackers.year;
}

export function endPresidency(state: GameState): void {
	if (state.project.phase !== 'idle') resetProject(state);
	state.presidentId = null;
	state.presidentTermStartYear = null;
}

// =============================================================================
// Project flow
// =============================================================================

export interface InitiateProjectResult {
	ok: boolean;
	error?: string;
	smallProject?: ProjectCard;
	largeProject?: ProjectCard;
}

export function initiateProjectSelection(state: GameState): InitiateProjectResult {
	if (!state.presidentId) return { ok: false, error: 'No president' };
	if (state.project.phase !== 'idle') return { ok: false, error: 'Project already in progress' };

	const activePlayers = getActivePlayers(state).length;
	const availableSmall = SMALL_PROJECTS.filter(
		(c) => c.committeeSize <= activePlayers - 1 || activePlayers <= 2
	);
	const availableLarge = LARGE_PROJECTS.filter((c) => c.committeeSize <= activePlayers - 1);
	const smallPool = availableSmall.length > 0 ? availableSmall : SMALL_PROJECTS;
	const largePool = availableLarge.length > 0 ? availableLarge : LARGE_PROJECTS;

	const smallPick = randomPickOne(smallPool);
	const largePick = randomPickOne(largePool);
	const smallWithSize: ProjectCard = {
		...smallPick,
		committeeSize: effectiveCommitteeSize(state, smallPick)
	};
	const largeWithSize: ProjectCard = {
		...largePick,
		committeeSize: effectiveCommitteeSize(state, largePick)
	};

	state.project = {
		...DEFAULT_PROJECT_STATE,
		phase: 'president-selecting',
		smallProject: smallWithSize,
		largeProject: largeWithSize
	};

	return { ok: true, smallProject: smallWithSize, largeProject: largeWithSize };
}

export function selectProject(state: GameState, projectId: string): ProjectCard | null {
	const fromPool =
		SMALL_PROJECTS.find((p) => p.id === projectId) ??
		LARGE_PROJECTS.find((p) => p.id === projectId) ??
		null;
	if (!fromPool) return null;
	const chosen: ProjectCard = { ...fromPool, committeeSize: effectiveCommitteeSize(state, fromPool) };
	state.project.selectedProject = chosen;
	state.project.phase = 'committee-selection';
	return chosen;
}

export function setCommittee(state: GameState, memberIds: string[]): boolean {
	if (!state.project.selectedProject) return false;
	const expected = state.project.selectedProject.committeeSize;
	if (memberIds.length !== expected) return false;
	state.project.committeeIds = memberIds;
	state.project.phase = 'committee-alerted';
	return true;
}

export function initiateVoting(state: GameState): boolean {
	if (state.project.phase !== 'committee-alerted') return false;
	state.project.phase = 'voting';
	state.project.votes = [];
	return true;
}

export interface VoteResolveResult {
	complete: boolean;
	resolved?: {
		project: ProjectCard;
		result: 'success' | 'failure';
		votes: CommitteeVote[];
	};
}

export function recordVote(state: GameState, vote: CommitteeVote): VoteResolveResult {
	if (!state.project.committeeIds.includes(vote.participantId)) return { complete: false };
	if (state.project.votes.find((v) => v.participantId === vote.participantId)) {
		return { complete: false };
	}
	state.project.votes = [...state.project.votes, vote];
	if (state.project.votes.length !== state.project.committeeIds.length) {
		return { complete: false };
	}
	return resolveProjectInternal(state);
}

function resolveProjectInternal(state: GameState): VoteResolveResult {
	const project = state.project.selectedProject;
	if (!project) return { complete: false };

	const supportCount = state.project.votes.filter((v) => v.vote === 'support').length;
	const needed = Math.ceil(project.committeeSize / 2);
	const result: 'success' | 'failure' = supportCount >= needed ? 'success' : 'failure';

	state.project.result = result;
	state.project.phase = 'resolved';

	if (result === 'success') {
		const committeeGood = state.project.votes.filter((v) => {
			const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
			return pr?.role.type === 'good-politician';
		});
		if (committeeGood.length > 0) state.trackers.publicSpending += project.cost;

		const committeeCorrupt = state.project.votes.filter((v) => {
			const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
			return pr?.role.type === 'corrupt-politician';
		});
		if (committeeCorrupt.length > 0) state.trackers.corruptionFund += project.kickback;

		state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - project.cost);
	}

	return {
		complete: true,
		resolved: { project, result, votes: state.project.votes }
	};
}

export function resetProject(state: GameState): void {
	state.project = { ...DEFAULT_PROJECT_STATE };
}

export function undoProjectSelection(state: GameState): boolean {
	if (state.project.phase !== 'committee-selection' && state.project.phase !== 'committee-alerted') {
		return false;
	}
	if (!state.project.smallProject || !state.project.largeProject) return false;
	state.project.selectedProject = null;
	state.project.committeeIds = [];
	state.project.votes = [];
	state.project.result = null;
	state.project.phase = 'president-selecting';
	return true;
}

// =============================================================================
// Abilities
// =============================================================================

export function spendPublicSpending(state: GameState, amount: number): boolean {
	if (state.trackers.publicSpending < amount) return false;
	state.trackers.publicSpending -= amount;
	return true;
}

export function spendCorruptionFund(state: GameState, amount: number): boolean {
	if (state.trackers.corruptionFund < amount) return false;
	state.trackers.corruptionFund -= amount;
	return true;
}

export function jailPlayer(state: GameState, participantId: string): boolean {
	const ps = state.playerStates[participantId];
	if (!ps || ps.status === 'eliminated') return false;
	ps.strikes += 1;
	if (ps.strikes === 1) {
		ps.status = 'suspended';
		ps.jailYearsRemaining = BALANCE.JAIL_SUSPENSION_YEARS;
	} else {
		ps.status = 'eliminated';
		ps.jailYearsRemaining = 0;
	}
	return true;
}

export function applyHitman(state: GameState, targetId: string): boolean {
	const ps = state.playerStates[targetId];
	if (!ps || ps.status === 'eliminated') return false;
	if (state.lawyerProtectedId === targetId) return false;

	const { HITMAN_COST } = computeAbilityCosts(
		state.trackers.publicSpendingTarget,
		state.trackers.corruptionFundTarget
	);
	if (!spendCorruptionFund(state, HITMAN_COST)) return false;
	ps.status = 'eliminated';
	ps.strikes = 2;
	return true;
}

export function executeAutoJail(state: GameState, targetId: string): boolean {
	const ps = state.playerStates[targetId];
	if (!ps || ps.status === 'eliminated') return false;
	const { AUTO_JAIL_COST } = computeAbilityCosts(
		state.trackers.publicSpendingTarget,
		state.trackers.corruptionFundTarget
	);
	if (!spendPublicSpending(state, AUTO_JAIL_COST)) return false;
	return jailPlayer(state, targetId);
}

export function applySilenceCoa(state: GameState): boolean {
	if (!spendCorruptionFund(state, BALANCE.SILENCE_COA_COST)) return false;
	state.coaSilencedThisYear = true;
	if (state.stealThisYear > 0) {
		const reduction = Math.min(state.stealThisYear, BALANCE.SILENCE_COA_COST);
		state.stealThisYear -= reduction;
		state.trackers.kabanNgBayan += reduction;
	}
	return true;
}

export function executeNakaw(state: GameState): { stolen: number } {
	const freeCorrupt = getFreeCorrupt(state);
	const amount = Math.min(freeCorrupt.length, state.trackers.kabanNgBayan);
	state.stealThisYear = amount;
	if (amount > 0) {
		state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - amount);
		state.trackers.corruptionFund += amount;
	}
	return { stolen: amount };
}

export function generateCoaAudit(state: GameState): CoaReport | null {
	const coaPlayer = state.playerRoles.find((pr) => pr.role.type === 'coa');
	if (!coaPlayer) return null;
	const lastProject = state.project.selectedProject;

	let kickbackOccurred = false;
	if (lastProject && state.project.result === 'success') {
		for (const vote of state.project.votes) {
			const playerRole = state.playerRoles.find((pr) => pr.participantId === vote.participantId);
			if (playerRole?.role.type === 'corrupt-politician') {
				kickbackOccurred = true;
				break;
			}
		}
	}

	const report: CoaReport = {
		year: state.trackers.year,
		projectName: lastProject?.name ?? 'No project last year',
		kickbackOccurred,
		silenced: state.coaSilencedThisYear
	};

	const auditEntry: AuditEntry = {
		year: state.trackers.year,
		projectName: lastProject?.name ?? 'No project last year',
		kickbackOccurred
	};
	state.audits = [...state.audits, auditEntry];

	return report;
}

// =============================================================================
// Year advance
// =============================================================================

export interface AdvanceYearResult {
	year: number;
	kabanNgBayan: number;
	playerStates: Record<string, PlayerGameState>;
	endedPresidency: boolean;
	activeCount: number;
}

export function advanceYear(state: GameState): AdvanceYearResult {
	const newYear = state.trackers.year + 1;
	state.trackers.year = newYear;
	state.round += 1;

	let endedPresidency = false;
	if (
		state.presidentId != null &&
		state.presidentTermStartYear != null &&
		state.trackers.year - state.presidentTermStartYear >= 2
	) {
		endPresidency(state);
		endedPresidency = true;
	}

	const activeCount = getActivePlayers(state).length;
	state.trackers.kabanNgBayan += activeCount;

	for (const id of Object.keys(state.playerStates)) {
		const ps = state.playerStates[id];
		if (ps.status === 'suspended') {
			ps.jailYearsRemaining -= 1;
			if (ps.jailYearsRemaining <= 0) {
				ps.status = 'active';
				ps.jailYearsRemaining = 0;
			}
		}
	}

	state.stealThisYear = 0;
	state.coaSilencedThisYear = false;
	state.lawyerProtectedId = null;

	return {
		year: state.trackers.year,
		kabanNgBayan: state.trackers.kabanNgBayan,
		playerStates: state.playerStates,
		endedPresidency,
		activeCount
	};
}

// =============================================================================
// Win + role change + log
// =============================================================================

export function evaluateWin(state: GameState): WinResult | null {
	const result = checkWinConditions(state);
	if (result) state.winCondition = result;
	return result;
}

export function changeRole(state: GameState, participantId: string, newRoleType: RoleType): Role | null {
	const idx = state.playerRoles.findIndex((pr) => pr.participantId === participantId);
	if (idx === -1) return null;
	const newRole = ROLES[newRoleType];
	state.playerRoles[idx] = { ...state.playerRoles[idx], role: newRole };
	return newRole;
}

export function logAction(state: GameState, message: string, category: GameEvent['category']): void {
	state.gameLog = [
		...state.gameLog,
		{ year: state.trackers.year, timestamp: Date.now(), message, category }
	];
}

export function endGame(state: GameState): void {
	Object.assign(state, createInitialGameState());
}

export function exportGameState(state: GameState) {
	return {
		phase: state.phase,
		playerRoles: [...state.playerRoles],
		round: state.round,
		presidentId: state.presidentId,
		presidentTermStartYear: state.presidentTermStartYear,
		project: { ...state.project },
		trackers: { ...state.trackers },
		playerStates: { ...state.playerStates },
		audits: [...state.audits],
		stealThisYear: state.stealThisYear,
		coaSilencedThisYear: state.coaSilencedThisYear,
		lawyerProtectedId: state.lawyerProtectedId,
		gameLog: [...state.gameLog],
		winCondition: state.winCondition
	};
}

// =============================================================================
// Cinematic helpers
// =============================================================================

export interface IntroSlide {
	roleType: RoleType;
	roleName: string;
	alignment: 'good' | 'corrupt' | 'neutral';
	teamLabel: string;
	players: string[];
}

export function buildIntroSlides(roleAssignments: PlayerRole[]): IntroSlide[] {
	const ROLE_ORDER: RoleType[] = [
		'good-politician',
		'ombudsperson',
		'coa',
		'lawyer',
		'citizen',
		'corrupt-politician'
	];
	const grouped = new Map<RoleType, PlayerRole[]>();
	for (const pr of roleAssignments) {
		const list = grouped.get(pr.role.type) ?? [];
		list.push(pr);
		grouped.set(pr.role.type, list);
	}
	return ROLE_ORDER.flatMap<IntroSlide>((roleType) => {
		const members = grouped.get(roleType);
		if (!members || members.length === 0) return [];
		const role = members[0].role;
		const teamLabel = role.alignment === 'corrupt' ? 'Mga Tiwali' : 'Mga Tapat';
		return [
			{
				roleType,
				roleName: role.name,
				alignment: role.alignment,
				teamLabel,
				players: members.map((p) => p.participantName)
			}
		];
	});
}

export type { GamePhase, GameState, PlayerRole, ProjectCard, ProjectPhase, VoteChoice, SpectatorEvent, CoaReport, CommitteeVote, Participant, RoleType, AuditEntry, WinResult, PlayerGameState };
