import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { RoomRegistry } from './room.js';
import { handleConnection } from './connection.js';

const PORT = Number.parseInt(process.env.PORT ?? '8080', 10);
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN ?? '*')
	.split(',')
	.map((o) => o.trim())
	.filter(Boolean);

const registry = new RoomRegistry();

const server = createServer((req, res) => {
	if (req.url === '/health' || req.url === '/healthz') {
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify({ ok: true, rooms: registry.size }));
		return;
	}
	res.writeHead(404);
	res.end('Not found');
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
	const origin = req.headers.origin;
	if (!isOriginAllowed(origin)) {
		console.warn(`[ws] rejecting upgrade from origin=${origin}`);
		socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
		socket.destroy();
		return;
	}
	wss.handleUpgrade(req, socket, head, (ws) => {
		wss.emit('connection', ws, req);
	});
});

wss.on('connection', (ws, req) => {
	handleConnection(ws, req, registry);
});

function isOriginAllowed(origin: string | undefined): boolean {
	if (ALLOWED_ORIGINS.includes('*')) return true;
	if (!origin) return false;
	return ALLOWED_ORIGINS.includes(origin);
}

server.listen(PORT, () => {
	console.log(`[korapsyon-server] listening on :${PORT}`);
	console.log(`[korapsyon-server] CORS allowed origins: ${ALLOWED_ORIGINS.join(', ') || '(none)'}`);
});

function shutdown(signal: string) {
	console.log(`[korapsyon-server] ${signal} received, shutting down`);
	wss.clients.forEach((ws) => ws.close(1001, 'Server shutting down'));
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
