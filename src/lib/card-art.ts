import type { RoleType } from '$lib/types/game';
import { cardTheme, flatCard, hasCard } from '$lib/tcg';

export const ROLE_ART: Record<RoleType, string> = {
	'good-politician': flatCard('good-politician'),
	'corrupt-politician': flatCard('corrupt-politician'),
	lawyer: flatCard('lawyer'),
	ombudsperson: flatCard('ombudsperson'),
	coa: flatCard('coa'),
	citizen: flatCard('citizen')
};

export const PRESIDENT_ART = flatCard('president');

export type ProjectCategory = 'agriculture' | 'education' | 'health' | 'infrastructure';

interface ProjectArt {
	id: string;
	category: ProjectCategory;
	image: string;
}

/** A project's card, or undefined while it has no artwork yet. */
export function projectArt(projectName: string): ProjectArt | undefined {
	const id = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	if (!hasCard(id)) return undefined;
	return { id, category: cardTheme(id) as ProjectCategory, image: flatCard(id) };
}
