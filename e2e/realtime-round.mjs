/**
 * Plays a real round against a running game server: one moderator and 13
 * players, each a plain WebSocket client. A second room sits idle at the same
 * time to check that hibernation keeps sockets and state.
 *
 *   pnpm party:dev
 *   node e2e/realtime-round.mjs [host]
 */
import assert from 'node:assert/strict';

const HOST = process.argv[2] ?? '127.0.0.1:2073';
const ORIGIN = 'http://localhost:5373';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_COUNT = 13;
/** Cloudflare hibernates a room after 10 idle seconds. */
const HIBERNATE_MS = 15_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const newCode = () =>
	Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % 32]).join('');

class Client {
	log = [];
	waiters = new Set();

	constructor(name, code) {
		this.name = name;
		this.code = code;
	}

	async open(origin = ORIGIN) {
		const scheme = /^(localhost|127\.)/.test(HOST) ? 'ws' : 'wss';
		// Node's WebSocket accepts headers, which the server's origin check needs.
		this.ws = new WebSocket(`${scheme}://${HOST}/parties/main/${this.code}`, {
			headers: { origin }
		});
		this.ws.addEventListener('message', (event) => {
			this.log.push(JSON.parse(event.data));
			for (const check of this.waiters) check();
		});
		await new Promise((resolve, reject) => {
			this.ws.addEventListener('open', resolve, { once: true });
			this.ws.addEventListener('error', () => reject(new Error('connection refused')), {
				once: true
			});
		});
		return this;
	}

	send(envelope) {
		this.ws.send(JSON.stringify(envelope));
	}

	command(command) {
		this.send({ kind: 'game-command', command });
	}

	/** Resolves with the first matching message at or after `from`. */
	waitFor(label, match, { from = 0, timeout = 8000 } = {}) {
		return new Promise((resolve, reject) => {
			const check = () => {
				const found = this.log.slice(from).find(match);
				if (!found) return;
				clearTimeout(timer);
				this.waiters.delete(check);
				resolve(found);
			};
			const timer = setTimeout(() => {
				this.waiters.delete(check);
				const seen = this.log.slice(from).map((m) => m.message?.type ?? m.code ?? m.kind);
				reject(new Error(`${this.name}: timed out waiting for ${label}; saw ${seen.join(', ')}`));
			}, timeout);
			this.waiters.add(check);
			check();
		});
	}

	relay(type, options) {
		return this.waitFor(type, (m) => m.kind === 'relay' && m.message.type === type, options);
	}

	async create() {
		await this.open();
		this.send({ kind: 'create-room', payload: { displayName: this.name } });
		this.seat = await this.waitFor('joined', (m) => m.kind === 'joined');
		return this;
	}

	async join() {
		await this.open();
		const from = this.log.length;
		this.send({
			kind: 'join',
			payload: {
				roomCode: this.code,
				displayName: this.name,
				persistedParticipantId: this.seat?.participantId,
				reclaimToken: this.seat?.reclaimToken
			}
		});
		const reply = await this.waitFor(
			'join reply',
			(m) => m.kind === 'joined' || m.kind === 'error',
			{ from }
		);
		if (reply.kind === 'error') throw new Error(reply.code);
		this.seat = reply;
		return this;
	}

	async drop() {
		const closed = new Promise((r) => this.ws.addEventListener('close', r, { once: true }));
		this.ws.close(1000);
		await closed;
	}
}

async function guards() {
	await assert.rejects(new Client('Stranger', newCode()).open('https://example.com'), /refused/);
	await assert.rejects(new Client('BadCode', 'nope').open(), /refused/);
	await assert.rejects(new Client('Lost', newCode()).join(), /ROOM_NOT_FOUND/);
	return 'blocks unknown origins, bad codes and rooms that do not exist';
}

async function idleRoom() {
	const code = newCode();
	const host = await new Client('Host', code).create();
	const guest = await new Client('Guest', code).join();
	await sleep(HIBERNATE_MS);

	const late = await new Client('Late', code).join();
	assert.equal(late.seat.participants.length, 3);
	assert.ok(late.seat.participants.every((p) => p.online), 'idle sockets still count as online');
	for (const client of [host, guest]) {
		await client.waitFor('peer-joined', (m) => m.participant?.name === 'Late');
	}
	await guest.drop();
	await host.waitFor('guest offline', (m) => m.kind === 'peer-presence' && !m.online);
	return 'idle room kept its seats and sockets';
}

async function fullRound() {
	const code = newCode();
	const host = await new Client('Moderator', code).create();
	const players = await Promise.all(
		Array.from({ length: PLAYER_COUNT }, (_, i) => new Client(`Player ${i + 1}`, code).join())
	);
	const everyone = [host, ...players];
	const byId = new Map(players.map((p) => [p.seat.participantId, p]));
	assert.equal(byId.size, PLAYER_COUNT);

	host.command({ kind: 'admin-start-game' });
	const startedAt = Date.now();
	await Promise.all(players.map((p) => p.relay('game-role-assignment')));
	await assert.rejects(new Client('Too late', code).join(), /GAME_IN_PROGRESS/);

	const president = players[0];
	host.command({ kind: 'admin-set-president', participantId: president.seat.participantId });
	await Promise.all(everyone.map((c) => c.relay('president-update')));

	host.command({ kind: 'admin-initiate-project' });
	const offer = await president.relay('project-selection-request');
	president.command({
		kind: 'player-select-project',
		projectId: offer.message.payload.largeProject.id
	});
	const picked = await host.relay('project-selected');
	const size = picked.message.payload.project.committeeSize;
	const committee = players.slice(1, 1 + size);

	host.command({
		kind: 'admin-set-committee',
		memberIds: committee.map((p) => p.seat.participantId)
	});
	await Promise.all(committee.map((p) => p.relay('committee-alert')));
	host.command({ kind: 'admin-initiate-voting' });
	await Promise.all(committee.map((p) => p.relay('vote-request')));

	// All votes land together, and one player votes twice.
	for (const p of committee) p.command({ kind: 'player-submit-vote', vote: 'support' });
	committee[0].command({ kind: 'player-submit-vote', vote: 'oppose' });
	const results = await Promise.all(everyone.map((c) => c.relay('project-resolved')));
	for (const { message } of results) {
		assert.equal(message.payload.result, 'success');
		assert.equal(message.payload.votes.length, size);
	}

	// A player drops mid-game, then comes back to the same seat.
	const dropped = players[5];
	await dropped.drop();
	await host.waitFor('offline', (m) => m.kind === 'peer-presence' && !m.online);
	const rejoinFrom = dropped.log.length;
	const seatId = dropped.seat.participantId;
	await dropped.join();
	assert.equal(dropped.seat.participantId, seatId);
	await dropped.relay('state-sync', { from: rejoinFrom });

	// Intro timers finish, night starts, then the room hibernates.
	await host.relay('phase-banner', { timeout: 45_000 });
	const introMs = Date.now() - startedAt;
	await sleep(5000 + HIBERNATE_MS);
	const afterSleep = dropped.log.length;
	await dropped.drop();
	await dropped.join();
	const { gameState } = (await dropped.relay('state-sync', { from: afterSleep })).message.payload;
	assert.equal(gameState.phase, 'night', 'timer-driven phase change was saved');
	assert.equal(gameState.project.result, 'success');
	assert.equal(gameState.playerRoles.length, PLAYER_COUNT);

	host.send({ kind: 'close-room' });
	await Promise.all(everyone.map((c) => c.waitFor('room-closed', (m) => m.kind === 'room-closed')));
	return `13-player round with a committee of ${size}; intro took ${(introMs / 1000).toFixed(1)}s`;
}

const checks = { guards, idleRoom, fullRound };
const outcomes = await Promise.allSettled(Object.values(checks).map((check) => check()));
outcomes.forEach((outcome, i) => {
	const name = Object.keys(checks)[i];
	if (outcome.status === 'fulfilled') console.log(`PASS ${name}: ${outcome.value}`);
	else console.error(`FAIL ${name}:`, outcome.reason);
});
process.exit(outcomes.some((o) => o.status === 'rejected') ? 1 : 0);
