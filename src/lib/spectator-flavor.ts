const FLAVOR: Record<string, string[]> = {
	governance: [
		'Mister Speaker, may we have order in this chamber!',
		'The honorable senator has been recognized.',
		'The session is now in order. Decorum, please.',
		'Ladies and gentlemen of the Senate, the floor is open.'
	],
	decision: [
		'Point of inquiry, Mister President!',
		'The committee is deliberating…',
		'Order! The chair will entertain motions.',
		'The session proceeds. Silence, please.'
	],
	'political-move': [
		'Gripo at kuryente — naranasan na ng lahat.',
		'Hindi lahat ng nangyayari sa Senado ay naririnig ng publiko.',
		'Ang batas ay parang lamok — madaling patayin kung hindi ka bantay.'
	],
	crisis: [
		'Point of order! This cannot stand!',
		'Objection, Mister President!',
		'The chamber erupts into murmurs…',
		'Pandemonium in the session hall!'
	],
	protection: [
		'The motion has been blocked by counsel.',
		'Privilege speech! This matter cannot proceed.',
		'The defense has been invoked.'
	],
	'project-outcome': [
		'The tally has been completed. Results are final.',
		'By majority vote — the decision stands.',
		'The clerk will read the final count.'
	],
	'year-banner': [
		'A new year of service begins.',
		'The people await the results of your tenure.',
		'Bagong taon, bagong pag-asa.'
	],
	'phase-banner': [
		'The session is now formally convened.',
		'Senators, to your positions.',
		'Order! The proceedings are about to begin.'
	],
	'kaban-collection': [
		'All active officials are reminded of their fiscal obligations.',
		'Contributions to the public fund are mandatory.',
		'The Treasury awaits your annual commitment.'
	],
	'discussion-open': [
		'You may now freely discuss the events on the floor.',
		'Open debate is permitted. Govern yourselves accordingly.',
		'The floor is yours, mga ginoo.'
	]
};

export function spectatorFlavor(type: string): string {
	const pool = FLAVOR[type] ?? ['The session continues…'];
	return pool[Math.floor(Math.random() * pool.length)];
}
