/**
 * The moderator's place in the round. The server knows the phase and the project, but
 * not which line comes next, so the guide keeps that on the moderator's own device.
 * The order and the lines follow docs/guide/moderator-reference.md.
 */
import { browser } from '$app/environment';

export type StepId =
	| 'meet'
	| 'night'
	| 'lawyer'
	| 'ombudsperson'
	| 'good'
	| 'corrupt'
	| 'coa'
	| 'day'
	| 'president'
	| 'project'
	| 'discussion'
	| 'jail'
	| 'year';

export interface GuideStep {
	id: StepId;
	title: string;
	part: 'Night' | 'Day';
}

const STEPS: GuideStep[] = [
	{ id: 'meet', title: 'Meet the roles', part: 'Night' },
	{ id: 'night', title: 'Eyes closed', part: 'Night' },
	{ id: 'lawyer', title: 'Lawyer', part: 'Night' },
	{ id: 'ombudsperson', title: 'Ombudsperson', part: 'Night' },
	{ id: 'good', title: 'Good Politicians', part: 'Night' },
	{ id: 'corrupt', title: 'Corrupt Politicians', part: 'Night' },
	{ id: 'coa', title: 'COA', part: 'Night' },
	{ id: 'day', title: 'Eyes open', part: 'Day' },
	{ id: 'president', title: 'President', part: 'Day' },
	{ id: 'project', title: 'Project', part: 'Day' },
	{ id: 'discussion', title: 'Discussion', part: 'Day' },
	{ id: 'jail', title: 'Jail vote', part: 'Day' },
	{ id: 'year', title: 'End the year', part: 'Day' }
];

/** Roles only meet each other once, before the first night. */
export function stepsFor(year: number): GuideStep[] {
	return year <= 1 ? STEPS : STEPS.filter((step) => step.id !== 'meet');
}

interface Place {
	year: number;
	step: StepId;
	/** Whom the Lawyer protects this year. The server does not track it. */
	protectedId: string | null;
	/** How much was stolen this year. Null while the Corrupt have not answered. */
	stolen: number | null;
	/** Last year's audit has gone to the COA. The server does not confirm it. */
	auditSent: boolean;
}

const fresh = (year: number): Place => ({
	year,
	step: year <= 1 ? 'meet' : 'night',
	protectedId: null,
	stolen: null,
	auditSent: false
});

export function createRoundGuide(code: string, year: number) {
	const key = `korapsyon_guide_${code}`;

	function load(): Place {
		if (!browser) return fresh(year);
		try {
			const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Place | null;
			return saved?.year === year ? { ...fresh(year), ...saved } : fresh(year);
		} catch {
			return fresh(year);
		}
	}

	const place = $state<Place>(load());

	function save(): void {
		if (browser) localStorage.setItem(key, JSON.stringify(place));
	}

	const steps = $derived(stepsFor(place.year));
	const index = $derived(steps.findIndex((step) => step.id === place.step));

	return {
		get steps() {
			return steps;
		},
		get index() {
			return index;
		},
		get current(): GuideStep {
			return steps[index];
		},
		get next(): GuideStep | undefined {
			return steps[index + 1];
		},
		get protectedId() {
			return place.protectedId;
		},
		set protectedId(id: string | null) {
			place.protectedId = id;
			save();
		},
		get stolen() {
			return place.stolen;
		},
		set stolen(amount: number | null) {
			place.stolen = amount;
			save();
		},
		get auditSent() {
			return place.auditSent;
		},
		set auditSent(sent: boolean) {
			place.auditSent = sent;
			save();
		},
		go(id: StepId): void {
			place.step = id;
			save();
		},
		advance(): void {
			const next = steps[index + 1];
			if (!next) return;
			place.step = next.id;
			save();
		},
		/** A new year starts from the top. Undoing a year lands back on its last step. */
		syncYear(now: number): void {
			if (now === place.year) return;
			const undone = now < place.year;
			Object.assign(place, fresh(now));
			if (undone) place.step = 'year';
			save();
		}
	};
}
