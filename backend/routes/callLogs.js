const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

module.exports = (db) => {
  // POST /call-logs — log a call
  router.post('/', authenticate, (req, res) => {
    const { clinic_id, call_disposition, notes, call_date } = req.body;
    if (!clinic_id || !call_disposition) {
      return res.status(400).json({ error: 'clinic_id and call_disposition required' });
    }

    const clinic = db.prepare('SELECT * FROM clinics WHERE id = ?').get(clinic_id);
    if (!clinic) return res.status(404).json({ error: 'Clinic not found' });
    if (req.user.role === 'freelancer' && clinic.assigned_freelancer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = db.prepare(
      'INSERT INTO call_logs (clinic_id, freelancer_id, call_disposition, notes, call_date) VALUES (?,?,?,?,?)'
    ).run(clinic_id, req.user.id, call_disposition, notes || null, call_date || new Date().toISOString().split('T')[0]);

    // Auto-advance pipeline status
    const statusMap = {
      'Ready for Expert': 'Ready for Expert',
    };
    if (statusMap[call_disposition] && clinic.pipeline_status !== 'Ready for Expert' &&
        clinic.pipeline_status !== 'Pitch Scheduled' && clinic.pipeline_status !== 'Closed / Onboarding') {
      db.prepare("UPDATE clinics SET pipeline_status='Ready for Expert', updated_at=datetime('now') WHERE id=?").run(clinic_id);
      db.prepare('INSERT INTO pipeline_events (clinic_id, changed_by, from_status, to_status, notes) VALUES (?,?,?,?,?)')
        .run(clinic_id, req.user.id, clinic.pipeline_status, 'Ready for Expert', 'Auto-advanced from call log');
    } else if (clinic.pipeline_status === 'Discovered' || clinic.pipeline_status === 'Socially Engaged') {
      db.prepare("UPDATE clinics SET pipeline_status='In Cold Outreach', updated_at=datetime('now') WHERE id=?").run(clinic_id);
      db.prepare('INSERT INTO pipeline_events (clinic_id, changed_by, from_status, to_status, notes) VALUES (?,?,?,?,?)')
        .run(clinic_id, req.user.id, clinic.pipeline_status, 'In Cold Outreach', 'Auto-advanced from first call');
    }

    res.json({ id: result.lastInsertRowid });
  });

  // GET /call-logs?clinic_id=&freelancer_id=&date=
  router.get('/', authenticate, (req, res) => {
    let query = `
      SELECT cl.*, u.name AS freelancer_name, c.clinic_name
      FROM call_logs cl
      JOIN users u ON cl.freelancer_id = u.id
      JOIN clinics c ON cl.clinic_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'freelancer') {
      query += ' AND cl.freelancer_id = ?'; params.push(req.user.id);
    }
    if (req.query.clinic_id)     { query += ' AND cl.clinic_id = ?'; params.push(req.query.clinic_id); }
    if (req.query.freelancer_id) { query += ' AND cl.freelancer_id = ?'; params.push(req.query.freelancer_id); }
    if (req.query.date)          { query += ' AND cl.call_date = ?'; params.push(req.query.date); }

    query += ' ORDER BY cl.created_at DESC LIMIT 200';
    res.json(db.prepare(query).all(...params));
  });

  return router;
};
