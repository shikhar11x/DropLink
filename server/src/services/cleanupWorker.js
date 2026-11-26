export function startCleanupWorker({ service, intervalSec, logger }) {
  let running = false;
  const tick = async (reason) => {
    if (running) return;
    running = true;
    try {
      const r = await service.cleanup();
      const busy = r.expired || r.orphans || r.failed || r.tmp;
      logger[busy ? 'info' : 'debug']({ reason, ...r }, 'cleanup run');
    } catch (err) {
      logger.error({ err }, 'cleanup run crashed');
    } finally { running = false; }
  };
  tick('startup');
  const timer = setInterval(() => tick('interval'), intervalSec * 1000);
  timer.unref();
  return { stop: () => clearInterval(timer), runNow: () => tick('manual') };
}