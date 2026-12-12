// Lanceur de production : démarre Next.js et s'arrête proprement (code 0) quand l'hébergeur
// l'arrête avec SIGTERM, par exemple pendant une mise à jour. Sans ça, Railway signale un « crash ».
import { createRequire } from "node:module";

for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => process.exit(0));

process.argv = [process.argv[0], "next", "start", ...process.argv.slice(2)];
createRequire(import.meta.url)("next/dist/bin/next");
