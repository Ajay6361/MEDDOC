import AuditLog from '../models/AuditLog.js';

// Records admin and pharmacist actions. Failures are logged but never block the action itself.
export async function audit(req, action, target, meta) {
  try {
    await AuditLog.create({
      actor: req.user?._id,
      actorRole: req.user?.role,
      action,
      target: target ? String(target) : undefined,
      meta,
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}
