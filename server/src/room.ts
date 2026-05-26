import { randomUUID, randomInt } from 'node:crypto';
import type { WebSocket } from 'ws';
import {
	ROOM_CODE_ALPHABET,
	ROOM_CODE_LENGTH,
	type ParticipantInfo,
	type PeerMessage,
	type ServerEnvelope
} from '../../shared/protocol.js';
import { createInitialGameState } from './game-engine.js';
import type { GameState } from '../../shared/game.js';

/** How long after a participant disconnects we keep their reclaim slot before
 *  garbage collecting it. Generous so a phone-locked player can come back. */
const RECLAIM_TTL_MS = 5 * 60 * 1000;

/** Empty rooms (no live sockets) are evicted after this delay. */
const ROOM_IDLE_TTL_MS = 10 * 60 * 1000;

interface ParticipantRecord {
	info: ParticipantInfo;
	reclaimToken: string;
	ws: WebSocket | null;
	disconnectedAt: number | null;
}

export class Room {
	readonly code: string;
	private participants = new Map<string, ParticipantRecord>();
	private adminId: string | null = null;
	private idleTimer: NodeJS.Timeout | null = null;
	/** Authoritative game state. Mutated by GameEngine functions in connection.ts. */
	readonly game: GameState = createInitialGameState();

	constructor(code: string) {
		this.code = code;
	}

	get size(): number {
		return this.participants.size;
	}

	get liveSocketCount(): number {
		let n = 0;
		for (const p of this.participants.values()) if (p.ws) n++;
		return n;
	}

	get adminParticipantId(): string | null {
		return this.adminId;
	}

	/** Players (non-admin, non-spectator) used for role assignment + counts. */
	listPlayers(): ParticipantInfo[] {
		return [...this.participants.values()]
			.map((p) => p.info)
			.filter((p) => !p.isAdmin && !p.isSpectator);
	}

	listParticipants(): ParticipantInfo[] {
		return [...this.participants.values()].map((p) => p.info);
	}

	listSpectators(): ParticipantInfo[] {
		return [...this.participants.values()]
			.map((p) => p.info)
			.filter((p) => p.isSpectator);
	}

	getParticipant(id: string): ParticipantInfo | undefined {
		return this.participants.get(id)?.info;
	}

	getSocket(id: string): WebSocket | null {
		return this.participants.get(id)?.ws ?? null;
	}

	/** Phase 2 gate: returns true if a brand-new joiner (no reclaim) is allowed
	 *  in. Spectators and players are both lobby-only — late joiners with a
	 *  valid reclaim token bypass this check in `reclaim()`. */
	canAcceptNewJoin(isSpectator: boolean): boolean {
		void isSpectator;
		return this.game.phase === 'lobby';
	}

	/** Add a brand-new participant. Returns their reclaim token. */
	addParticipant(input: {
		displayName: string;
		isAdmin: boolean;
		isSpectator?: boolean;
		participantId?: string;
		ws: WebSocket;
	}): { participantId: string; reclaimToken: string; info: ParticipantInfo } {
		const id = input.participantId ?? randomUUID();
		const info: ParticipantInfo = {
			id,
			peerId: id,
			name: input.displayName,
			isAdmin: input.isAdmin,
			isSpectator: input.isSpectator ?? false,
			joinedAt: Date.now()
		};
		const reclaimToken = randomUUID();
		this.participants.set(id, {
			info,
			reclaimToken,
			ws: input.ws,
			disconnectedAt: null
		});
		if (input.isAdmin) this.adminId = id;
		this.cancelIdleEviction();
		return { participantId: id, reclaimToken, info };
	}

	/** Reattach a new WS to an existing participant via reclaim token. */
	reclaim(
		participantId: string,
		reclaimToken: string,
		displayName: string,
		ws: WebSocket
	): ParticipantInfo | null {
		const rec = this.participants.get(participantId);
		if (!rec || rec.reclaimToken !== reclaimToken) return null;
		if (Date.now() - (rec.disconnectedAt ?? 0) > RECLAIM_TTL_MS && rec.disconnectedAt !== null) {
			return null;
		}
		if (rec.ws && rec.ws !== ws) {
			try {
				rec.ws.close(4000, 'Reclaimed by another socket');
			} catch {
				/* ignore */
			}
		}
		rec.ws = ws;
		rec.disconnectedAt = null;
		rec.info.name = displayName;
		this.cancelIdleEviction();
		return rec.info;
	}

	markDisconnected(participantId: string, ws: WebSocket): void {
		const rec = this.participants.get(participantId);
		if (!rec) return;
		if (rec.ws !== ws) return;
		rec.ws = null;
		rec.disconnectedAt = Date.now();
		if (this.liveSocketCount === 0) this.scheduleIdleEviction();
	}

	dropParticipant(participantId: string): ParticipantRecord | undefined {
		const rec = this.participants.get(participantId);
		if (!rec) return undefined;
		this.participants.delete(participantId);
		if (this.adminId === participantId) this.adminId = null;
		if (this.liveSocketCount === 0) this.scheduleIdleEviction();
		return rec;
	}

	transferAdmin(newAdminId: string): boolean {
		const target = this.participants.get(newAdminId);
		if (!target || target.info.isSpectator) return false;
		if (this.adminId) {
			const oldAdmin = this.participants.get(this.adminId);
			if (oldAdmin) oldAdmin.info.isAdmin = false;
		}
		target.info.isAdmin = true;
		this.adminId = newAdminId;
		return true;
	}

	sendTo(participantId: string, envelope: ServerEnvelope): boolean {
		const ws = this.getSocket(participantId);
		if (!ws || ws.readyState !== ws.OPEN) return false;
		ws.send(JSON.stringify(envelope));
		return true;
	}

	/** Send an arbitrary PeerMessage to one participant, wrapped as a relay. */
	relayTo(participantId: string, from: string, message: PeerMessage): boolean {
		return this.sendTo(participantId, { kind: 'relay', from, message });
	}

	broadcast(envelope: ServerEnvelope, exclude?: string): void {
		for (const [id, rec] of this.participants) {
			if (id === exclude) continue;
			if (!rec.ws || rec.ws.readyState !== rec.ws.OPEN) continue;
			rec.ws.send(JSON.stringify(envelope));
		}
	}

	/** Broadcast a PeerMessage (wrapped in a 'relay' envelope) from a synthetic
	 *  "server" sender. Used for server-authored state updates that should look
	 *  to clients like normal in-band traffic. */
	broadcastFromServer(message: PeerMessage, exclude?: string): void {
		this.broadcast({ kind: 'relay', from: '__server__', message }, exclude);
	}

	/** Periodic garbage-collection pass. Returns true if the room should be evicted. */
	gc(now: number): boolean {
		for (const [id, rec] of this.participants) {
			if (rec.ws === null && rec.disconnectedAt !== null && now - rec.disconnectedAt > RECLAIM_TTL_MS) {
				this.participants.delete(id);
				if (this.adminId === id) this.adminId = null;
				this.broadcast({ kind: 'peer-left', participantId: id });
			}
		}
		if (this.participants.size === 0) return true;
		return false;
	}

	private scheduleIdleEviction(): void {
		this.cancelIdleEviction();
		this.idleTimer = setTimeout(() => {
			if (this.liveSocketCount === 0) this.participants.clear();
		}, ROOM_IDLE_TTL_MS);
	}

	private cancelIdleEviction(): void {
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = null;
		}
	}
}

export class RoomRegistry {
	private rooms = new Map<string, Room>();
	private gcInterval: NodeJS.Timeout;

	constructor() {
		this.gcInterval = setInterval(() => this.runGc(), 60_000);
		this.gcInterval.unref();
	}

	get size(): number {
		return this.rooms.size;
	}

	get(code: string): Room | undefined {
		return this.rooms.get(code.toUpperCase());
	}

	createRoom(): Room {
		for (let attempt = 0; attempt < 10; attempt++) {
			const code = generateRoomCode();
			if (!this.rooms.has(code)) {
				const room = new Room(code);
				this.rooms.set(code, room);
				return room;
			}
		}
		throw new Error('Could not allocate a unique room code');
	}

	dispose(code: string): void {
		this.rooms.delete(code.toUpperCase());
	}

	private runGc(): void {
		const now = Date.now();
		for (const [code, room] of this.rooms) {
			const empty = room.gc(now);
			if (empty) this.rooms.delete(code);
		}
	}
}

function generateRoomCode(): string {
	let code = '';
	for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
		code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)];
	}
	return code;
}
