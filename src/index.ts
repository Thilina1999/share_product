import app from "./app";
import http from 'http';

import { port } from './config';

const server = http.createServer(app);

server.listen(port, "0.0.0.0", () => {
  console.log(`API started at http://localhost:${port}`);
});