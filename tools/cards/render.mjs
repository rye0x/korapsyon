/**
 * Step 3 of the card art: lays out every card in HTML and photographs it.
 *
 *   node --experimental-strip-types tools/cards/render.mjs <work-dir> [id]
 *
 * Writes PNGs into <work-dir>/faces: field-<theme>, back, and per card <id>.frame
 * (transparent) and <id>.flat (everything), plus layout.json for the 3D card.
 * Set CHROME to use a specific browser binary.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { LARGE_PROJECTS, PRESIDENT_INFO, ROLES, SMALL_PROJECTS } from '../../shared/game.ts';

const work = resolve(process.argv[2]);
const only = process.argv[3];
const out = `${work}/faces`;
mkdirSync(out, { recursive: true });
const data = (path, type) => `data:image/${type};base64,${readFileSync(path).toString('base64')}`;
const seal = data(`${work}/seal.png`, 'png');
const sizes = JSON.parse(readFileSync(`${work}/sizes.json`, 'utf8'));

const THEMES = {
	good: { tone: '#2f62a8', deep: '#0c1c38', label: '#23569c' },
	corrupt: { tone: '#c41a22', deep: '#3a0408', label: '#a3141b' },
	president: { tone: '#8a5a33', deep: '#28160a', label: '#7a4319' },
	agriculture: { tone: '#4b8564', deep: '#10261d', label: '#2c6448' },
	education: { tone: '#3a6aa6', deep: '#0f2140', label: '#23569c' },
	health: { tone: '#b0303a', deep: '#330a10', label: '#9a1f2a' },
	infrastructure: { tone: '#6b7a86', deep: '#182028', label: '#43535f' }
};

/** The quotes are the printed cards' own words. The abilities are short forms of shared/game.ts. */
const CHARACTERS = [
	{
		id: 'good-politician',
		art: 'GoodPolitician',
		theme: 'good',
		name: 'Good Politician',
		tag: 'Good side',
		quote: 'Serve the nation by contributing to project implementation and fighting corruption.',
		moves: [['Auto Jail', 'Force a jail vote on a player.', 'Half the Public Spending goal']]
	},
	{
		id: 'corrupt-politician',
		art: 'BadPolitician',
		theme: 'corrupt',
		name: 'Corrupt Politician',
		tag: 'Corrupt side',
		quote: '',
		moves: [
			['Nakaw', 'Steal 1 for each free corrupt politician. All must agree.', 'Free'],
			['Suhol', 'Silence the COA in this round’s Discussion.', '3 million'],
			['Tokhang', 'Remove a player for good.', 'Half the Corruption goal']
		]
	},
	{
		id: 'lawyer',
		art: 'Lawyer',
		theme: 'good',
		name: 'Lawyer',
		tag: 'Good side',
		quote: 'Protect the good people from misaccusation.',
		moves: [
			['Protect', 'Keep one player out of jail this round.', 'Once a year'],
			['Save', 'Stop one Tokhang.', 'Once a game']
		]
	},
	{
		id: 'ombudsperson',
		art: 'Ombudsperson',
		theme: 'good',
		name: 'Ombudsperson',
		tag: 'Good side',
		quote: 'See through people’s identities. Catch the corrupt ones.',
		moves: [['Investigate', 'Learn in secret whether one player is good or bad.', 'Hidden Phase']]
	},
	{
		id: 'coa',
		art: 'COA',
		theme: 'good',
		name: 'Commission on Audit',
		tag: 'Good side',
		quote: 'Report the truth behind the Kaban ng Bayan, unless forcibly silenced.',
		moves: [['Audit', 'Learn in secret whether the last project paid a kickback.', 'Every year']]
	},
	{
		id: 'citizen',
		art: 'Citizen',
		theme: 'good',
		name: 'Citizen',
		tag: 'Good side',
		quote: 'You are the heart of the nation. Use your votes wisely.',
		moves: [['Vote', 'Vote in jail votes and speak in Discussion.', 'Always']]
	},
	{
		id: 'president',
		art: 'President',
		theme: 'president',
		name: 'President',
		tag: 'Elected',
		quote: 'The highest power for three years. Take charge and lead projects.',
		moves: [
			['Double vote', 'Your jail vote counts as two.', 'In office'],
			['Closed doors', 'Only you see who is on the committee.', 'In office']
		]
	}
].map((card, i, all) => ({ ...card, kind: 'character', count: `${i + 1}/${all.length}` }));

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const artKey = (name) => name.replace(/ /g, '_').toLowerCase();
const projectArt = Object.keys(sizes).filter((n) => /^[BS]_/.test(n));
const SECTORS = {
	Agri: 'agriculture',
	Educ: 'education',
	Health: 'health',
	Infras: 'infrastructure'
};
const projects = [...SMALL_PROJECTS, ...LARGE_PROJECTS].flatMap((p) => {
	const art = projectArt.find(
		(n) => n.split('_').slice(2).join('_').toLowerCase() === artKey(p.name)
	);
	if (!art) return [];
	return [
		{
			id: slug(p.name),
			art,
			theme: SECTORS[art.split('_')[1]],
			name: p.name,
			kind: 'project',
			tag: p.size === 'small' ? 'Small project' : 'Big project',
			project: p
		}
	];
});
/** All projects form one set, kept together by sector. */
const ORDER = Object.values(SECTORS);
const PROJECTS = projects
	.toSorted((a, b) => ORDER.indexOf(a.theme) - ORDER.indexOf(b.theme))
	.map((card, i, all) => ({ ...card, count: `${i + 1}/${all.length}` }));

const css = `
*{box-sizing:border-box;margin:0}
body{width:900px;height:1260px;background:transparent;font-family:'IBM Plex Sans';color:#14171a}
.card{position:relative;width:900px;height:1260px;overflow:hidden;border-radius:46px}
.field{position:absolute;inset:0;background:radial-gradient(circle at 50% 36%,var(--tone) 0%,var(--tone) 22%,var(--deep) 92%)}
.rays{position:absolute;left:50%;top:36%;width:2400px;height:2400px;translate:-50% -50%;background:repeating-conic-gradient(rgb(255 240 215/.17) 0 7.5deg,transparent 7.5deg 15deg);mask:radial-gradient(circle,transparent 9%,#000 15%,#000 32%,transparent 58%)}
.weave{position:absolute;inset:0;opacity:.2;mix-blend-mode:overlay;background:repeating-linear-gradient(45deg,#fff 0 11px,transparent 11px 22px),repeating-linear-gradient(-45deg,#000 0 11px,transparent 11px 22px)}
.seal{position:absolute;left:50%;top:36%;width:660px;translate:-50% -50%;filter:grayscale(1) contrast(1.1);mix-blend-mode:soft-light;opacity:.95}
.corrupt .seal{rotate:180deg}
.figure{position:absolute;filter:drop-shadow(0 14px 16px rgb(0 0 0/.55))}
.band{position:absolute;inset:0;border:22px solid #0a0d10;border-top-width:92px;border-radius:46px}
.band::after{content:'';position:absolute;inset:0;border:3px solid #cfc5b0;border-radius:6px}
.top{position:absolute;inset:0 42px auto;height:92px;display:flex;align-items:center;justify-content:space-between;color:#efe7d6;font:700 42px 'Big Shoulders';letter-spacing:.03em}
.front{position:absolute;inset:auto 22px 22px;display:flex;flex-direction:column}
.name{position:relative;z-index:1;align-self:flex-start;max-width:826px;margin:0 0 -26px 16px;padding:14px 40px 16px 30px;background:#0a0d10;color:#efe7d6;transform:skewX(-7deg);transform-origin:left bottom;font:900 104px/.88 'Big Shoulders';text-transform:uppercase;letter-spacing:.01em;box-shadow:0 7px 0 var(--label)}
.panel{background:#efe7d6;border-radius:4px 4px 25px 25px;padding:56px 34px 26px;min-height:250px;clip-path:polygon(0 26px,100% 0,100% 100%,0 100%)}
.quote{font:italic 500 31px/1.32 'IBM Plex Sans';color:#3c4145;margin-bottom:16px}
.move{display:grid;grid-template-columns:1fr auto;align-items:baseline;column-gap:20px;padding-top:12px}
.move+.move{margin-top:12px;border-top:2px solid rgb(20 23 26/.16)}
.move b{font:900 50px/1 'Big Shoulders';color:var(--label);text-transform:uppercase}
.move i{font:600 26px 'IBM Plex Sans';color:#3c4145}
.move p{grid-column:1/-1;font:500 31px/1.28 'IBM Plex Sans'}
.stats{display:grid;grid-template-columns:repeat(3,1fr);padding-top:6px}
.stats div{padding-left:22px;border-left:4px solid var(--label)}
.stats b{display:block;font:900 128px/.9 'Big Shoulders';color:var(--label)}
.stats em{display:block;font:700 30px/1.2 'IBM Plex Sans';margin-top:4px}
.stats span{font:500 26px/1.2 'IBM Plex Sans';color:#3c4145}
.sheet{position:absolute;inset:92px 22px 22px;padding:44px 46px 30px;background:#efe7d6;border-radius:4px 4px 25px 25px;font:500 var(--size)/1.34 'IBM Plex Sans'}
.sheet h1{margin-bottom:22px;color:var(--label);font:900 92px/.88 'Big Shoulders';text-transform:uppercase;transform:skewX(-7deg);transform-origin:left bottom}
.sheet li{list-style:none;margin-top:.62em;padding-top:.62em;border-top:2px solid rgb(20 23 26/.18)}
.sheet ul{padding:0;margin-top:1em}.sheet b{color:var(--label);font-weight:700}
.only-field .band,.only-field .top,.only-field .front,.only-field .figure{display:none}
.only-frame .field,.only-frame .rays,.only-frame .weave,.only-frame .seal,.only-frame .figure{display:none}
.back .field{background:radial-gradient(circle at 50% 50%,#27323b 0%,#0d1318 70%)}
.back .rays,.back .seal{top:50%}.back .seal{width:600px;filter:none;mix-blend-mode:normal;opacity:1}
.back .band{border-width:30px}
`;
const fonts =
	'https://fonts.googleapis.com/css2?family=Big+Shoulders:opsz,wght@10..72,600..900&family=IBM+Plex+Sans:ital,wght@0,400..700;1,500&display=block';

function face(card) {
	const front =
		card.kind === 'character'
			? `${card.quote ? `<p class="quote">${card.quote}</p>` : ''}${card.moves.map(([name, text, cost]) => `<div class="move"><b>${name}</b><i>${cost}</i><p>${text}</p></div>`).join('')}`
			: `<div class="stats"><div><b>${card.project.cost}</b><em>Cost</em><span>million</span></div><div><b>${card.project.committeeSize}</b><em>Committee</em><span>players</span></div><div><b>${card.project.kickback}</b><em>Kickback</em><span>million</span></div></div>`;
	return `<div class="top"><span>${card.tag}</span><span>${card.count}</span></div>
		<img class="figure" src="${data(`${work}/${card.art}.png`, 'png')}">
		<div class="front"><h1 class="name">${card.name}</h1><div class="panel">${front}</div></div>`;
}
/** The reverse: the full rules from shared/game.ts, set as large as they fit. */
function rules(card) {
	let intro, facts;
	if (card.kind === 'project') {
		const { cost, kickback, committeeSize } = card.project;
		intro = `The President proposes it, and ${committeeSize} ${committeeSize === 1 ? 'player votes' : 'players vote'} on it in secret. One oppose vote stops it.`;
		facts = [
			`Public Spending — ${cost} million is added if it passes with a good politician on the committee.`,
			`Corruption Fund — ${kickback} million is added if it passes with a corrupt politician on the committee.`
		];
	} else {
		const info = card.id === 'president' ? PRESIDENT_INFO : ROLES[card.id];
		intro = info.description;
		facts = info.abilities;
	}
	const item = (text) => {
		const [, lead, rest] = text.match(/^([^—:]{3,16}) — (.*)$/s) ?? [];
		return `<li>${lead ? `<b>${lead}.</b> ${rest}` : text}</li>`;
	};
	return `<div class="top"><span>${card.tag}</span><span>${card.count}</span></div>
		<div class="sheet"><h1>${card.name}</h1><p>${intro}</p><ul>${facts.map(item).join('')}</ul></div>`;
}
const page = (
	theme,
	body,
	extra = ''
) => `<!doctype html><link rel="stylesheet" href="${fonts}"><style>${css}</style>
	<div class="card ${theme} ${extra}" style="--tone:${THEMES[theme]?.tone ?? '#27323b'};--deep:${THEMES[theme]?.deep ?? '#0d1318'};--label:${THEMES[theme]?.label ?? '#a3141b'}">
	<div class="field"></div><div class="rays"></div><div class="weave"></div><img class="seal" src="${seal}"><div class="band"></div>${body}</div>`;

/** Pack wrappers: a crimped strip above and below, the title, and the pack's best figures. */
const PACKS = {
	characters: {
		theme: 'corrupt',
		name: 'Characters',
		count: CHARACTERS.length,
		art: ['GoodPolitician', 'President', 'BadPolitician']
	},
	projects: {
		theme: 'education',
		name: 'Projects',
		count: PROJECTS.length,
		art: [
			'S_Agri_Fertilizer_Subsidy',
			'B_Infras_Railway_Feasibility_Study',
			'B_Health_Public_Hospital_Expansion'
		]
	}
};
const packCss = `body,.card.pack{height:1440px;border-radius:0}.pack .field{background:radial-gradient(circle at 50% 56%,var(--tone) 0%,var(--tone) 24%,var(--deep) 95%)}
.pack .rays,.pack .seal{top:56%}.pack .rays{width:3200px;height:3200px}.pack .seal{width:820px}.pack .band{display:none}
.pack h1{position:absolute;left:0;right:0;top:186px;text-align:center;color:#efe7d6;font:900 172px/.85 'Big Shoulders';letter-spacing:.02em;text-transform:uppercase;transform:skewX(-7deg);text-shadow:0 10px 0 #0a0d10}
.pack img.f{position:absolute;filter:drop-shadow(0 20px 26px rgb(0 0 0/.6))}
.pack .foot{position:absolute;inset:auto 0 108px;height:196px;background:#0a0d10;color:#efe7d6;display:flex;align-items:center;justify-content:space-between;padding:0 60px;clip-path:polygon(0 34px,100% 0,100% 100%,0 100%);font:900 94px/1 'Big Shoulders';text-transform:uppercase;white-space:nowrap}
.pack .foot span{font:600 40px 'IBM Plex Sans';text-transform:none}
.pack .crimp{position:absolute;left:0;right:0;height:112px;background:#0a0d10}`;
function pack(p) {
	const place =
		p.name === 'Characters'
			? [
					'left:-150px;bottom:240px;width:640px',
					'right:-150px;bottom:240px;width:640px',
					'left:90px;bottom:240px;width:720px'
				]
			: [
					'left:-40px;top:400px;width:440px',
					'right:-60px;top:410px;width:560px',
					'left:130px;bottom:285px;width:640px'
				];
	return page(
		p.theme,
		`<style>${packCss}</style><h1>Korapsyon</h1>${p.art.map((a, i) => `<img class="f" style="${place[i]}" src="${data(`${work}/${a}.png`, 'png')}">`).join('')}
		<div class="foot">${p.name}<span>${p.count} cards</span></div><div class="crimp" style="top:0"></div><div class="crimp" style="bottom:0"></div>`,
		'pack'
	);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME });
const layout = {};
async function shoot(jobs) {
	const tab = await browser.newPage({ viewport: { width: 900, height: 1260 } });
	for (let job; (job = jobs.shift()); ) await job(tab);
	await tab.close();
}
const snap = (tab, name) => tab.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
const show = async (tab, html) => {
	await tab.setContent(html, { waitUntil: 'load' });
	await tab.evaluate(() => document.fonts.ready);
};

const jobs = [
	...(only
		? []
		: [
				async (tab) => {
					await show(tab, page('back', '', 'back'));
					await snap(tab, 'back');
				},
				...Object.keys(THEMES).map((theme) => async (tab) => {
					await show(tab, page(theme, '', 'only-field'));
					await snap(tab, `field-${theme}`);
				})
			]),
	...Object.entries(PACKS)
		.filter(([key]) => !only || key.includes(only))
		.map(([key, p]) => async (tab) => {
			await tab.setViewportSize({ width: 900, height: 1440 });
			await show(tab, pack(p));
			await snap(tab, `pack-${key}`);
			await tab.setViewportSize({ width: 900, height: 1260 });
		}),
	...[...CHARACTERS, ...PROJECTS]
		.filter((c) => !only || c.id.includes(only))
		.map((card) => async (tab) => {
			await show(tab, page(card.theme, face(card)));
			const [w, h] = sizes[card.art];
			const box = await tab.evaluate(
				({ w, h, bust }) => {
					const name = document.querySelector('.name'),
						figure = document.querySelector('.figure');
					// Long names step down in size until they fit on two lines.
					for (
						let size = 104;
						size > 56 && name.getBoundingClientRect().height > (bust ? 130 : 180);
						size -= 4
					)
						name.style.fontSize = `${size}px`;
					const split = name.getBoundingClientRect().top;
					let scale, x, y;
					if (bust) {
						// the head breaks out over the top band, the chest runs behind the name
						scale = Math.min(850 / w, (split + 90 - 44) / h);
						x = 450 - (w * scale) / 2;
						y = split + 90 - h * scale;
					} else {
						const room = split - 118;
						scale = Math.min(830 / w, room / h);
						x = 450 - (w * scale) / 2;
						y = 102 + (room - h * scale) / 2;
					}
					Object.assign(figure.style, { left: `${x}px`, top: `${y}px`, width: `${w * scale}px` });
					return {
						figure: [x, y, w * scale, h * scale].map(Math.round),
						split: Math.round(split) - 12
					};
				},
				{ w, h, bust: card.kind === 'character' }
			);
			layout[card.id] = { theme: card.theme, art: card.art, ...box };
			await snap(tab, `${card.id}.flat`);
			await tab.evaluate(() => document.querySelector('.card').classList.add('only-frame'));
			await snap(tab, `${card.id}.frame`);
			await show(tab, page(card.theme, rules(card)));
			await tab.evaluate(() => {
				const sheet = document.querySelector('.sheet');
				const title = sheet.querySelector('h1');
				for (let size = 92; size > 50 && title.offsetHeight > 170; size -= 4)
					title.style.fontSize = `${size}px`;
				for (let size = 46; size >= 28; size -= 1) {
					sheet.style.setProperty('--size', `${size}px`);
					if (sheet.scrollHeight <= sheet.clientHeight) break;
				}
			});
			await snap(tab, `${card.id}.rules`);
		})
];
console.log(jobs.length, 'jobs');
await Promise.all(Array.from({ length: 4 }, () => shoot(jobs)));
await browser.close();
// A partial render updates its own cards and keeps the rest.
const before = only ? JSON.parse(readFileSync(`${out}/layout.json`, 'utf8')) : {};
writeFileSync(`${out}/layout.json`, JSON.stringify({ ...before, ...layout }, null, 1));
console.log(Object.keys(layout).length, 'cards');
