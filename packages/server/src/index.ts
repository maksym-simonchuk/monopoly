import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { Server } from 'socket.io';

const PORT = Number(process.env.PORT ?? 3000);
const STATIC = join(import.meta.dirname, '../../client/dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

const http = createServer((req, res) => {
  const path = join(STATIC, (req.url ?? '/').split('?')[0]!);
  const file = path.startsWith(STATIC) && existsSync(path) && extname(path) ? path : join(STATIC, 'index.html');
  if (!existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

new Server(http).on('connection', (socket) => {
  socket.emit('hello', { ok: true });
});

http.listen(PORT, () => console.log(`http://localhost:${PORT}`));
