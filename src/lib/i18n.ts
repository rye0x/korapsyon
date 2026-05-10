const PANG_ORDINALS: Record<number, string> = {
	1: 'Unang',
	2: 'Pangalawang',
	3: 'Pangatlong',
	4: 'Pang-apat na',
	5: 'Panlimang',
	6: 'Pang-anim na',
	7: 'Pampitong',
	8: 'Pangwalong',
	9: 'Pansiyam na',
	10: 'Pansampung'
};

export function tagalogYear(n: number): string {
	const word = PANG_ORDINALS[n] ?? `Ika-${n} na`;
	return `${word} Taon`;
}

export function tagalogPhaseLabel(phase: 'day' | 'night'): string {
	return phase === 'day' ? 'Magandang Umaga' : 'Gabi ng Lagim';
}

export function tagalogPhaseSublabel(phase: 'day' | 'night'): string {
	return phase === 'day' ? 'Nasa ayos ang sesyon' : 'Gumagalaw ang mga masasamang tao!';
}
