import client from 'prom-client';

export const register = new client.Registry();
client.collectDefaultMetrics({ register });

export const httpRequestDuration = new client.Histogram({
  name: 'droplink_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.05, 0.1, 0.3, 1, 3],
  registers: [register],
});
export const activeRooms = new client.Gauge({ name: 'droplink_active_rooms', help: 'Active rooms', registers: [register] });
export const connectedDevices = new client.Gauge({ name: 'droplink_connected_devices', help: 'Connected devices (sockets)', registers: [register] });
export const signalingEvents = new client.Counter({ name: 'droplink_signaling_events_total', help: 'Signaling events relayed', labelNames: ['type'], registers: [register] });

export const uploadsTotal = new client.Counter({ name: 'droplink_uploads_total', help: 'Accepted uploads', registers: [register] });
export const filesExpiredTotal = new client.Counter({ name: 'droplink_files_expired_total', help: 'Files deleted by expiry', registers: [register] });
export const orphansRemovedTotal = new client.Counter({ name: 'droplink_orphan_files_removed_total', help: 'Orphan files removed from disk', registers: [register] });
export const cleanupErrorsTotal = new client.Counter({ name: 'droplink_cleanup_errors_total', help: 'Cleanup failures', registers: [register] });
export const downloadRejectedTotal = new client.Counter({ name: 'droplink_download_rejected_total', help: 'Rejected downloads', labelNames: ['reason'], registers: [register] });

// Computed at scrape time so the numbers always match the database.
export function bindStorageGauges(getTotals, maxBytes) {
  new client.Gauge({ name: 'droplink_storage_active_files', help: 'Active stored files', registers: [register],
    async collect() { this.set((await getTotals()).files); } });
  new client.Gauge({ name: 'droplink_storage_active_bytes', help: 'Bytes held by active files', registers: [register],
    async collect() { this.set((await getTotals()).bytes); } });
  new client.Gauge({ name: 'droplink_storage_limit_bytes', help: 'Configured storage cap', registers: [register] }).set(maxBytes);
}