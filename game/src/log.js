// Kestrel Run — the discovery log. One job: remember what was found,
// in the order it happened, with a mission-clock timestamp.
export function newLog() {
  return [];
}

export function addLog(log, clockSeconds, text, kind = 'info') {
  const total = Math.max(0, Math.floor(clockSeconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  log.push({ at: `T+${mm}:${ss}`, text, kind });
  if (log.length > 30) log.shift();
  return log[log.length - 1];
}

export function recentLog(log, count = 8) {
  return log.slice(-count);
}
