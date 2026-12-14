const RECENT_TOKEN_GRACE_SECONDS = 15 * 60;

export default {
  async scheduled(event, env, ctx) {
    const cutoff = Math.floor(event.scheduledTime / 1000) - RECENT_TOKEN_GRACE_SECONDS;
    ctx.waitUntil(env.DB.batch([
      env.DB.prepare("DELETE FROM tokens WHERE created_at <= ?").bind(cutoff),
      env.DB.prepare("DELETE FROM ip_reputation_cache")
    ]));
  }
};
