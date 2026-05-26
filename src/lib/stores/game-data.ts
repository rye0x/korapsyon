import type { ProjectState, Trackers, Role, RoleType } from '$lib/types/game';
import { BALANCE } from '$lib/types/game';

export const MIN_PLAYERS = 13;
export const MAX_PLAYERS = 16;
export const FIXED_ROLES_COUNT = 8; // 2 Good + 3 Corrupt + 1 Lawyer + 1 Ombudsperson + 1 COA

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
