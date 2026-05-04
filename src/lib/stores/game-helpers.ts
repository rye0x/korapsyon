import type {
	Participant,
	PlayerRole,
	RoleType,
	PlayerGameState,
	WinResult,
	GameState
} from '$lib/types/game';
import { FIXED_ROLES_COUNT, ROLES } from './game-data';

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

export function generateRoleAssignments(players: Participant[]): PlayerRole[] {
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
	for (let i = 0; i < citizenCount; i++) {
		rolePool.push('citizen');
	}
	const shuffledRoles = shuffleArray(rolePool);
	const shuffledPlayers = shuffleArray(players);
	return shuffledPlayers.map((player, index) => ({
		participantId: player.id,
		participantName: player.name,
		role: ROLES[shuffledRoles[index]]
	}));
}

export function initPlayerStates(playerRoles: PlayerRole[]): Record<string, PlayerGameState> {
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

	const corruptPoliticians = state.playerRoles.filter((pr) => pr.role.type === 'corrupt-politician');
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
