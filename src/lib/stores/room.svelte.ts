import { browser } from '$app/environment';

export interface Participant {
	id: string;
	name: string;
	isAdmin: boolean;
	joinedAt: number;
}

export interface RoomState {
	code: string | null;
	isAdmin: boolean;
	participants: Participant[];
	localParticipant: Participant | null;
	isConnected: boolean;
	error: string | null;
}

function generateRoomCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let code = '';
	for (let i = 0; i < 6; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

function generateParticipantId(): string {
	return crypto.randomUUID();
}

function createRoomStore() {
	let state = $state<RoomState>({
		code: null,
		isAdmin: false,
		participants: [],
		localParticipant: null,
		isConnected: false,
		error: null
	});

	function getStoredName(): string | null {
		if (!browser) return null;
		return localStorage.getItem('participant_name');
	}

	function setStoredName(name: string): void {
		if (browser) {
			localStorage.setItem('participant_name', name);
		}
	}

	function createRoom(participantName: string): string {
		const code = generateRoomCode();
		const participantId = generateParticipantId();

		const localParticipant: Participant = {
			id: participantId,
			name: participantName,
			isAdmin: true,
			joinedAt: Date.now()
		};

		setStoredName(participantName);

		state = {
			code,
			isAdmin: true,
			participants: [localParticipant],
			localParticipant,
			isConnected: true,
			error: null
		};

		if (browser) {
			sessionStorage.setItem(
				`room_${code}`,
				JSON.stringify({
					code,
					adminId: participantId,
					createdAt: Date.now()
				})
			);
		}

		return code;
	}

	function joinRoom(code: string, participantName: string): boolean {
		const normalizedCode = code.toUpperCase().trim();

		const participantId = generateParticipantId();

		const localParticipant: Participant = {
			id: participantId,
			name: participantName,
			isAdmin: false,
			joinedAt: Date.now()
		};

		setStoredName(participantName);

		state = {
			code: normalizedCode,
			isAdmin: false,
			participants: [localParticipant],
			localParticipant,
			isConnected: true,
			error: null
		};

		return true;
	}

	function leaveRoom(): void {
		if (state.code && browser) {
			sessionStorage.removeItem(`room_${state.code}`);
		}

		state = {
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			error: null
		};
	}

	function addParticipant(participant: Participant): void {
		if (!state.participants.find((p) => p.id === participant.id)) {
			state.participants = [...state.participants, participant];
		}
	}

	function removeParticipant(participantId: string): void {
		state.participants = state.participants.filter((p) => p.id !== participantId);
	}

	function setError(error: string | null): void {
		state.error = error;
	}

	function updateParticipantName(name: string): void {
		if (state.localParticipant) {
			state.localParticipant.name = name;
			setStoredName(name);
			state.participants = state.participants.map((p) =>
				p.id === state.localParticipant?.id ? { ...p, name } : p
			);
		}
	}

	return {
		get state() {
			return state;
		},
		get code() {
			return state.code;
		},
		get isAdmin() {
			return state.isAdmin;
		},
		get participants() {
			return state.participants;
		},
		get localParticipant() {
			return state.localParticipant;
		},
		get isConnected() {
			return state.isConnected;
		},
		get error() {
			return state.error;
		},
		getStoredName,
		createRoom,
		joinRoom,
		leaveRoom,
		addParticipant,
		removeParticipant,
		setError,
		updateParticipantName
	};
}

export const roomStore = createRoomStore();
