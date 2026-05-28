/**
 * Shared transport protocol between the SvelteKit frontend (src/) and the
 * Fly.io WebSocket server (server/). The server treats `PeerMessage` as
 * opaque in Phase 1 — it just relays envelopes. Phase 2 will give the
 * server understanding of the inner `type` and payload.
 */

import type { RoleType } from './game';

/** Opaque game-layer envelope. Carries the existing client message protocol. */
export interface PeerMessage {
	type: string;
	payload: unknown;
	timestamp: number;
}

/** Server's view of a participant — kept structurally compatible with the
 * client's `Participant` type so we can hand it straight back over the wire. */
export interface ParticipantInfo {
	id: string;
	name: string;
	isAdmin: boolean;
	isSpectator?: boolean;
	joinedAt: number;
	/** Legacy field from the WebRTC era. Equal to `id` in the WS transport. */
	peerId?: string;
	/** Whether the participant currently has a live socket. `false` = seat held
	 *  for reclaim after a drop/refresh. `undefined` is treated as online. */
	online?: boolean;
}

export interface JoinPayload {
	roomCode: string;
	displayName: string;
	persistedParticipantId?: string;
	reclaimToken?: string;
	isSpectator?: boolean;
}

export interface CreateRoomPayload {
	displayName: string;
	persistedParticipantId?: string;
}

/**
 * Game commands. Sent by clients (admin or players) to the server, which
 * validates, mutates authoritative state, and broadcasts results.
 *
 * Naming: admin-* commands require the sender to be the room admin.
 */
export type GameCommand =
	// --- Admin-only commands ---
	/** Start the game. With no `roleAssignments`, roles are assigned randomly.
	 *  With `roleAssignments` (admin-pick mode), each player's role is set
	 *  explicitly — the server validates it against the standard distribution. */
	| { kind: 'admin-start-game'; roleAssignments?: Array<{ participantId: string; roleType: RoleType }> }
	| { kind: 'admin-set-president'; participantId: string }
	| { kind: 'admin-end-presidency' }
	| { kind: 'admin-send-message'; toParticipantId: string; toName: string; message: string }
	| { kind: 'admin-initiate-project' }
	| { kind: 'admin-resend-project-selection' }
	| { kind: 'admin-undo-project-selection' }
	| { kind: 'admin-set-committee'; memberIds: string[] }
	| { kind: 'admin-initiate-voting' }
	| { kind: 'admin-reset-project' }
	| { kind: 'admin-jail-player'; targetId: string }
	| { kind: 'admin-auto-jail'; targetId: string }
	| { kind: 'admin-hitman'; targetId: string }
	| { kind: 'admin-silence-coa' }
	| { kind: 'admin-execute-nakaw' }
	| { kind: 'admin-announce-kaban' }
	| { kind: 'admin-send-coa-audit' }
	| { kind: 'admin-advance-year' }
	| { kind: 'admin-enter-phase'; phase: 'day' | 'night' }
	| { kind: 'admin-change-role'; participantId: string; newRoleType: string }
	/** Cast a committee member's vote on their behalf (fallback for a player with
	 *  technical difficulties, so voting isn't blocked waiting on them). */
	| { kind: 'admin-cast-vote'; participantId: string; vote: 'support' | 'oppose' }
	| { kind: 'admin-end-game' }
	// --- Player commands ---
	| { kind: 'player-select-project'; projectId: string }
	| { kind: 'player-submit-vote'; vote: 'support' | 'oppose' }
	| { kind: 'player-close-role-reveal' }
	| { kind: 'player-close-president-reveal' }
	| { kind: 'player-dismiss-message' }
	| { kind: 'player-close-coa-inbox' };

export type ClientEnvelope =
	| { kind: 'create-room'; payload: CreateRoomPayload }
	| { kind: 'join'; payload: JoinPayload }
	| { kind: 'leave' }
	/** Generic broadcast / direct-send. Used for flows the server doesn't (yet) own
	 *  — admin-message, participant-list pushes, admin-transfer hand-offs.
	 *  Game state mutations go through `game-command` instead. */
	| { kind: 'broadcast'; message: PeerMessage; excludeSelf?: boolean }
	| { kind: 'send'; to: string; message: PeerMessage }
	| { kind: 'kick'; targetParticipantId: string; reason?: string }
	| { kind: 'close-room'; reason?: string }
	| { kind: 'admin-transfer'; newAdminParticipantId: string }
	/** A non-admin participant takes over the admin role because the seat is
	 *  vacant (admin left) or the admin has been offline past the server's
	 *  grace window. Server validates — no params needed. */
	| { kind: 'claim-admin' }
	| { kind: 'ping' }
	| { kind: 'game-command'; command: GameCommand };

export type ServerErrorCode =
	| 'ROOM_NOT_FOUND'
	| 'ROOM_CODE_TAKEN'
	| 'NAME_REQUIRED'
	| 'NOT_ADMIN'
	| 'NOT_IN_ROOM'
	| 'TARGET_NOT_FOUND'
	| 'GAME_IN_PROGRESS'
	| 'ADMIN_PRESENT'
	| 'PROTOCOL_ERROR'
	| 'INTERNAL_ERROR';

export type ServerEnvelope =
	| {
			kind: 'joined';
			participantId: string;
			reclaimToken: string;
			isAdmin: boolean;
			roomCode: string;
			participants: ParticipantInfo[];
	  }
	| { kind: 'error'; code: ServerErrorCode; message: string }
	| { kind: 'peer-joined'; participant: ParticipantInfo }
	| { kind: 'peer-left'; participantId: string }
	/** Presence change for a participant who is staying in the room: their
	 *  socket dropped (`online: false`) or they reclaimed it (`online: true`).
	 *  Unlike `peer-left`, the participant must NOT be removed from the list. */
	| { kind: 'peer-presence'; participantId: string; online: boolean }
	| { kind: 'relay'; from: string; message: PeerMessage }
	| { kind: 'kicked'; reason?: string }
	| { kind: 'room-closed'; reason?: string }
	| { kind: 'admin-changed'; newAdminParticipantId: string }
	| { kind: 'pong' };

/** 6-char room code alphabet (excludes confusing chars like O, 0, I, 1). */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

/**
 * Generate a room code. On the PartyKit transport the room id lives in the
 * connection URL, so the code is minted **client-side** before connecting (the
 * Fly server used to mint it server-side in `create-room`). Uses Web Crypto so
 * it runs in the browser, Node 20+, and Cloudflare Workers alike.
 */
export function generateRoomCode(): string {
	const bytes = new Uint8Array(ROOM_CODE_LENGTH);
	crypto.getRandomValues(bytes);
	let code = '';
	for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
		code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
	}
	return code;
}
