/** The layered art behind the 3D cards. Built by tools/cards. */
import layout from '$lib/assets/tcg/layout.json';
import back from '$lib/assets/tcg/back.webp';
import charactersPack from '$lib/assets/tcg/pack/characters.webp';
import projectsPack from '$lib/assets/tcg/pack/projects.webp';

export interface CardLayers {
	/** Foil background, shared by a side or a project sector. */
	field: string;
	/** Border, name plate and rules panel, on a transparent sheet. */
	frame: string;
	/** The reverse of an opened card: its full rules. */
	rules: string;
	figure: string;
	/** Grey map of how far each part of the figure stands off the card. */
	height: string;
	/** Everything in one picture, for flat uses. */
	flat: string;
	/** Figure position on the 900 by 1260 sheet: x, y, width, height. */
	figureBox: [number, number, number, number];
	/** Where the raised name plate starts, in sheet pixels from the top. */
	split: number;
	/** Full foil. Small projects have only a light one. */
	holo: boolean;
}

export type PackKey = 'characters' | 'projects';

type Files = Record<string, string>;

function byName(files: Files): Map<string, string> {
	return new Map(
		Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url])
	);
}

const fields = byName(
	import.meta.glob('./assets/tcg/field/*.webp', { eager: true, query: '?url', import: 'default' })
);
const frames = byName(
	import.meta.glob('./assets/tcg/frame/*.webp', { eager: true, query: '?url', import: 'default' })
);
const figures = byName(
	import.meta.glob('./assets/tcg/figure/*.webp', { eager: true, query: '?url', import: 'default' })
);
const heights = byName(
	import.meta.glob('./assets/tcg/height/*.webp', { eager: true, query: '?url', import: 'default' })
);
const flats = byName(
	import.meta.glob('./assets/tcg/flat/*.webp', { eager: true, query: '?url', import: 'default' })
);
const rules = byName(
	import.meta.glob('./assets/tcg/rules/*.webp', { eager: true, query: '?url', import: 'default' })
);

const cards = layout as unknown as Record<
	string,
	{ theme: string; figure: CardLayers['figureBox']; split: number }
>;

export const CARD_BACK = back;

export function hasCard(id: string): boolean {
	return id in cards;
}

/** The sector or side whose colours the card wears. */
export function cardTheme(id: string): string {
	return cards[id].theme;
}

export function flatCard(id: string): string {
	return flats.get(id)!;
}

export const PACK_ART: Record<PackKey, string> = {
	characters: charactersPack,
	projects: projectsPack
};

export function cardLayers(id: string, holo = true): CardLayers {
	const card = cards[id];
	return {
		field: fields.get(card.theme)!,
		frame: frames.get(id)!,
		rules: rules.get(id)!,
		figure: figures.get(id)!,
		height: heights.get(id)!,
		flat: flats.get(id)!,
		figureBox: card.figure,
		split: card.split,
		holo
	};
}
