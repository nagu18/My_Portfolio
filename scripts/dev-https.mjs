import { readFileSync } from "node:fs";
import { createServer } from "vite";

const certPath = process.env.DEV_HTTPS_CERT;
const keyPath = process.env.DEV_HTTPS_KEY;
if (!certPath || !keyPath) {
  console.error("Set DEV_HTTPS_CERT and DEV_HTTPS_KEY to your trusted certificate and private key paths.");
  process.exit(1);
}

const server = await createServer({
  server: {
    host: "0.0.0.0",
    https: { cert: readFileSync(certPath), key: readFileSync(keyPath) },
  },
});
await server.listen();
server.printUrls();
