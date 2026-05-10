const FLAVOR: Record<string, string[]> = {
	governance: [
		'Ginoo Speaker, ayusin natin ang sesyon!',
		'Kinilala na ang kagalang-galang na senador.',
		'Magsagawa po tayo ng disiplina, mga kasama.',
		'Ang kapulungan ay nakaayos na — sana lang manatili.'
	],
	decision: [
		'Point of inquiry, ginoong Pangulo!',
		'Pinag-iisipan pa ng komite… o pinaglalamayan na lang.',
		'Ayos! Tatanggapin ng tagapangulo ang mga mosyon.',
		'Tahimik muna tayo, baka may makarinig sa labas.'
	],
	'political-move': [
		'Gripo at kuryente — naranasan na ng lahat.',
		'Hindi lahat ng nangyayari sa Senado ay naririnig ng publiko.',
		'Ang batas ay parang lamok — madaling patayin kung hindi ka bantay.',
		'Kapag may pera, may paraan… kapag walang pera, may dahilan.',
		'Hindi lahat ng nakangiti sa publiko, kaibigan ng publiko.'
	],
	crisis: [
		'Aba, may umiyak sa likod!',
		'Tutol ako, ginoong Pangulo!',
		'Nag-iingay na ang kapulungan…',
		'Eskandalo na naman? Pang-ilan na ito ngayong linggo?'
	],
	protection: [
		'Hinarang ng abogado ang mosyon.',
		'Privilege speech! Hindi puwedeng magpatuloy ito.',
		'Tinawagan na ang depensa — buti pa, may natitirang batas.'
	],
	'project-outcome': [
		'Tapos na ang bilangan. Final na ang resulta.',
		'Sa pamamagitan ng nakararami — ito ang nanalo.',
		'Babasahin ng kalihim ang huling bilang.'
	],
	'year-banner': [
		'Bagong taon ng paglilingkod nagsisimula.',
		'Naghihintay ang bayan sa resulta ng inyong panunungkulan.',
		'Bagong taon, bagong pag-asa — sana hindi pang-eksena lang.'
	],
	'phase-banner': [
		'Pormal nang nagsimula ang sesyon.',
		'Mga senador, sa inyong puwesto.',
		'Ayusin natin! Magsisimula na ang proseso.'
	],
	'kaban-collection': [
		'Paalala sa lahat ng aktibong opisyal sa kanilang pananagutan sa pondo.',
		'Sapilitan po ang ambag sa pondo ng bayan.',
		'Naghihintay ang Treasury sa inyong taunang ambag.'
	],
	'discussion-open': [
		'Pwede na po kayong magsalita ng malaya.',
		'Bukas na ang debate. Maganang pag-uusap, mga kasama.',
		'Ang sahig ay sa inyo, mga ginoo.'
	]
};

export function spectatorFlavor(type: string): string {
	const pool = FLAVOR[type] ?? ['Nagpapatuloy ang sesyon…'];
	return pool[Math.floor(Math.random() * pool.length)];
}
