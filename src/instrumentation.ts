// Lancé une fois au démarrage du serveur : démarre les tâches automatiques (chacune à son rythme).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startScheduler } = await import("./lib/jobs");
  startScheduler();
}
