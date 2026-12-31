import type { RoleType } from '$lib/types/game';
import goodPolitician from '$lib/assets/cards/characters/good-politician.webp';
import badPolitician from '$lib/assets/cards/characters/bad-politician.webp';
import lawyer from '$lib/assets/cards/characters/lawyer.webp';
import ombudsperson from '$lib/assets/cards/characters/ombudsperson.webp';
import coa from '$lib/assets/cards/characters/coa.webp';
import citizen from '$lib/assets/cards/characters/citizen.webp';
import president from '$lib/assets/cards/characters/president.webp';
import agriculture from '$lib/assets/cards/categories/agriculture.webp';
import education from '$lib/assets/cards/categories/education.webp';
import health from '$lib/assets/cards/categories/health.webp';
import infrastructure from '$lib/assets/cards/categories/infrastructure.webp';

export const ROLE_ART: Record<RoleType, string> = {
	'good-politician': goodPolitician,
	'corrupt-politician': badPolitician,
	lawyer,
	ombudsperson,
	coa,
	citizen
};

export const PRESIDENT_ART = president;

export const CATEGORY_ART = { agriculture, education, health, infrastructure };
export type ProjectCategory = keyof typeof CATEGORY_ART;

interface ProjectArt {
	category: ProjectCategory;
	image: string;
}

const projectFiles = import.meta.glob<string>('./assets/cards/projects/*.webp', {
	eager: true,
	query: '?url',
	import: 'default'
});

/** Files are named `<category>__<size>__<project-slug>.webp`. */
const artBySlug = new Map<string, ProjectArt>(
	Object.entries(projectFiles).map(([path, image]) => {
		const [category, , slug] = path.split('/').pop()!.replace('.webp', '').split('__');
		return [slug, { category: category as ProjectCategory, image }];
	})
);

export function projectArt(projectName: string): ProjectArt | undefined {
	return artBySlug.get(projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}
