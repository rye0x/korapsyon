import type { Connection } from 'partyserver';
import type {
	ParticipantInfo,
	PeerMessage,
	ServerEnvelope
} from '../shared/protocol';
import { createInitialGameState } from './game-engine';
import type { GameState } from '../shared/game';

/** How long after a participant disconnects we keep their reclaim slot before
 *  it is no longer reclaimable. Generous so a phone-locked player can come back.
 *  (Enforced lazily at reclaim time — no timer, unlike the old Fly server.)
 *  NOTE: the admin seat is exempt from this entirely — see `reclaim()`. */
const RECLAIM_TTL_MS = 30 * 60 * 1000;

interface ParticipantRecord {
	info: ParticipantInfo;
	reclaimToken: string;
	conn: Connection | null;
	disconnectedAt: number | null;
}

/** Serializable room state for Durable Object storage (survives hibernation /
 *  eviction). Live `conn` sockets are intentionally omitted — they're rebuilt as
 *  participants reconnect. */
export interface RoomSnapshot {
	participants: Array<{
		info: ParticipantInfo;
		reclaimToken: string;
		disconnectedAt: number | null;
	}>;
	adminId: string | null;
	game: GameState;
}

/**
 * One game room. There is exactly **one Room per Durable Object** (its name is
 * the room code), so there is no RoomRegistry and no idle-eviction timer.
 */
export class Room {
	readonly code: string;
	private participants = new Map<string, ParticipantRecord>();
	private adminId: string | null = null;
	/** Authoritative game state. Mutated by game-engine functions via game-commands. */
	readonly game: GameState = createInitialGameState();

	/** `onTimerChange` saves the room after a timer (not a message) changes it. */
	constructor(
		code: string,
		readonly onTimerChange: () => void
	) {
		this.code = code;
	}

	get size(): number {
		return this.participants.size;
	}

	get liveSocketCount(): number {
		let n = 0;
		for (const p of this.participants.values()) if (p.conn) n++;
		return n;
	}

	get adminParticipantId(): string | null {
		return this.adminId;
	}

	listPlayers(): ParticipantInfo[] {
		return [...this.participants.values()]
			.map((p) => p.info)
			.filter((p) => !p.isAdmin && !p.isSpectator);
	}

	listParticipants(): ParticipantInfo[] {
		return [...this.participants.values()].map((p) => p.info);
	}

	listSpectators(): ParticipantInfo[] {
		return [...this.participants.values()].map((p) => p.info).filter((p) => p.isSpectator);
	}

	getParticipant(id: string): ParticipantInfo | undefined {
		return this.participants.get(id)?.info;
	}

	getSocket(id: string): Connection | null {
		return this.participants.get(id)?.conn ?? null;
	}

	/** Lobby gate: a brand-new joiner (no valid reclaim) is only allowed in
	 *  during the lobby phase. Late joiners with a valid reclaim token bypass
	 *  this check in `reclaim()`. */
	canAcceptNewJoin(isSpectator: boolean): boolean {
		void isSpectator;
		return this.game.phase === 'lobby';
	}

	addParticipant(input: {
		displayName: string;
		isAdmin: boolean;
		isSpectator?: boolean;
		participantId?: string;
		conn: Connection;
	}): { participantId: string; reclaimToken: string; info: ParticipantInfo } {
		const id = input.participantId ?? crypto.randomUUID();
		// If this id is already the room's admin, re-adding it (e.g. a rejoin that
		// fell through the reclaim path) must NOT silently demote the host — that
		// would leave `adminId` pointing at a participant whose `isAdmin` is false.
		const isAdmin = input.isAdmin || id === this.adminId;
		const info: ParticipantInfo = {
			id,
			peerId: id,
			name: input.displayName,
			isAdmin,
			isSpectator: input.isSpectator ?? false,
			joinedAt: Date.now(),
			online: true
		};
		const reclaimToken = crypto.randomUUID();
		this.participants.set(id, {
			info,
			reclaimToken,
			conn: input.conn,
			disconnectedAt: null
		});
		if (isAdmin) this.adminId = id;
		return { participantId: id, reclaimToken, info };
	}

	/** Reattach a new connection to an existing participant via reclaim token. */
	reclaim(
		participantId: string,
		reclaimToken: string,
		displayName: string,
		conn: Connection
	): ParticipantInfo | null {
		const rec = this.participants.get(participantId);
		if (!rec || rec.reclaimToken !== reclaimToken) return null;
		// The admin seat never expires: losing the host bricks the room, and a
		// host who locks their phone or backgrounds the tab is the most common
		// way to exceed the TTL. Other seats still expire so stale records don't
		// linger forever.
		const isAdmin = participantId === this.adminId;
		if (
			!isAdmin &&
			rec.disconnectedAt !== null &&
			Date.now() - rec.disconnectedAt > RECLAIM_TTL_MS
		) {
			return null;
		}
		if (rec.conn && rec.conn.id !== conn.id) {
			try {
				rec.conn.close(4000, 'Reclaimed by another socket');
			} catch {
				/* ignore */
			}
		}
		rec.conn = conn;
		rec.disconnectedAt = null;
		rec.info.name = displayName;
		rec.info.online = true;
		return rec.info;
	}

	markDisconnected(participantId: string, conn: Connection): void {
		const rec = this.participants.get(participantId);
		if (!rec) return;
		if (rec.conn?.id !== conn.id) return;
		rec.conn = null;
		rec.disconnectedAt = Date.now();
		rec.info.online = false;
	}

	dropParticipant(participantId: string): ParticipantRecord | undefined {
		const rec = this.participants.get(participantId);
		if (!rec) return undefined;
		this.participants.delete(participantId);
		if (this.adminId === participantId) this.adminId = null;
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

	/** True when the admin seat is effectively unattended: either no admin set,
	 *  or the current admin's socket has been gone for at least `graceMs`.
	 *  Used to gate `claim-admin` so a wifi blip can't be race-claimed. */
	isAdminAbsent(graceMs: number): boolean {
		if (this.adminId === null) return true;
		const rec = this.participants.get(this.adminId);
		if (!rec) return true;
		if (rec.conn) return false;
		if (rec.disconnectedAt === null) return false;
		return Date.now() - rec.disconnectedAt >= graceMs;
	}

	/** Force the admin role onto a specific participant — used by `claim-admin`
	 *  when the seat is vacant or stale. Returns true on success, false if the
	 *  target doesn't exist or is a spectator. Unlike `transferAdmin`, this does
	 *  not require the previous admin to still be present. */
	claimAdmin(newAdminId: string): boolean {
		const target = this.participants.get(newAdminId);
		if (!target || target.info.isSpectator) return false;
		if (this.adminId && this.adminId !== newAdminId) {
			const oldAdmin = this.participants.get(this.adminId);
			if (oldAdmin) oldAdmin.info.isAdmin = false;
		}
		target.info.isAdmin = true;
		this.adminId = newAdminId;
		return true;
	}

	/** If the admin seat is vacant, promote the oldest non-spectator to admin.
	 *  Prefers a currently-connected candidate so the new admin can act
	 *  immediately, but falls back to the oldest offline seat if everyone is
	 *  disconnected. Returns the new admin id, or null if no promotion happened
	 *  (seat already filled, or no eligible candidate). */
	promoteAdminIfMissing(): string | null {
		if (this.adminId !== null) return null;
		const eligible = [...this.participants.values()]
			.filter((p) => !p.info.isSpectator)
			.sort((a, b) => a.info.joinedAt - b.info.joinedAt);
		const next = eligible.find((p) => p.conn) ?? eligible[0];
		if (!next) return null;
		next.info.isAdmin = true;
		this.adminId = next.info.id;
		return next.info.id;
	}

	sendTo(participantId: string, envelope: ServerEnvelope): boolean {
		const conn = this.getSocket(participantId);
		if (!conn || conn.readyState !== WebSocket.OPEN) return false;
		conn.send(JSON.stringify(envelope));
		return true;
	}

	/** Send an arbitrary PeerMessage to one participant, wrapped as a relay. */
	relayTo(participantId: string, from: string, message: PeerMessage): boolean {
		return this.sendTo(participantId, { kind: 'relay', from, message });
	}

	broadcast(envelope: ServerEnvelope, exclude?: string): void {
		for (const [id, rec] of this.participants) {
			if (id === exclude) continue;
			if (!rec.conn || rec.conn.readyState !== WebSocket.OPEN) continue;
			rec.conn.send(JSON.stringify(envelope));
		}
	}

	/** Broadcast a PeerMessage (wrapped in a 'relay' envelope) from a synthetic
	 *  "server" sender. Used for server-authored state updates that should look
	 *  to clients like normal in-band traffic. */
	broadcastFromServer(message: PeerMessage, exclude?: string): void {
		this.broadcast({ kind: 'relay', from: '__server__', message }, exclude);
	}

	/** Reset the room to a fresh, empty state (used on close-room). */
	dispose(): void {
		this.participants.clear();
		this.adminId = null;
		Object.assign(this.game, createInitialGameState());
	}

	/** Capture serializable state for persistence (omits live sockets). */
	toSnapshot(): RoomSnapshot {
		return {
			participants: [...this.participants.values()].map((r) => ({
				info: r.info,
				reclaimToken: r.reclaimToken,
				disconnectedAt: r.disconnectedAt
			})),
			adminId: this.adminId,
			game: this.game
		};
	}

	/** Rebuild from a persisted snapshot after a hibernation/eviction. Everyone is
	 *  marked offline (no live socket) until they reconnect and reclaim their seat. */
	restore(snapshot: RoomSnapshot): void {
		this.participants.clear();
		for (const p of snapshot.participants) {
			this.participants.set(p.info.id, {
				info: { ...p.info, online: false },
				reclaimToken: p.reclaimToken,
				conn: null,
				disconnectedAt: p.disconnectedAt ?? Date.now()
			});
		}
		this.adminId = snapshot.adminId;
		Object.assign(this.game, snapshot.game);
	}

	/** Reconnect a restored seat to a socket that stayed open during hibernation. */
	reattach(participantId: string, conn: Connection): void {
		const rec = this.participants.get(participantId);
		if (!rec) return;
		rec.conn = conn;
		rec.disconnectedAt = null;
		rec.info.online = true;
	}

	/** True if this participant id belongs to the current game (a player role or
	 *  the admin) — used to allow identity-based rejoin when a reclaim token is
	 *  missing/lost but the person is demonstrably part of the running game. */
	isKnownParticipant(participantId: string): boolean {
		if (participantId === this.adminId) return true;
		return this.game.playerRoles.some((pr) => pr.participantId === participantId);
	}
}
