// Lancé une fois au démarrage du serveur : démarre les tâches automatiques.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { runJobs } = await import("./lib/jobs");
  const tick = () => runJobs().catch((e) => console.error("[automatisations]", e));
  setTimeout(tick, 5_000);
  setInterval(tick, 10 * 60_000);
}
