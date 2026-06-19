const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

module.exports = (db) => {
  // GET /clinics — list (freelancers see only their assigned clinics)
  router.get('/', authenticate, (req, res) => {
    const { status, region, tier, search } = req.query;
    let query = `
      SELECT c.*, u.name AS freelancer_name
      FROM clinics c
      LEFT JOIN users u ON c.assigned_freelancer_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'freelancer') {
      query += ' AND c.assigned_freelancer_id = ?';
      params.push(req.user.id);
    }
    if (status)  { query += ' AND c.pipeline_status = ?'; params.push(status); }
    if (region)  { query += ' AND c.region = ?'; params.push(region); }
    if (tier)    { query += ' AND c.clinic_tier = ?'; params.push(tier); }
    if (search)  { query += ' AND (c.clinic_name LIKE ? OR c.location_address LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    query += ' ORDER BY c.clinic_tier ASC, c.clinic_name ASC';
    res.json(db.prepare(query).all(...params));
  });

  // GET /clinics/:id
  router.get('/:id', authenticate, (req, res) => {
    const clinic = db.prepare(`
      SELECT c.*, u.name AS freelancer_name
      FROM clinics c LEFT JOIN users u ON c.assigned_freelancer_id = u.id
      WHERE c.id = ?
    `).get(req.params.id);

    if (!clinic) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'freelancer' && clinic.assigned_freelancer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(clinic);
  });

  // PATCH /clinics/:id/status — update pipeline status
  router.patch('/:id/status', authenticate, (req, res) => {
    const { status, notes } = req.body;
    const validStatuses = ['Discovered','Socially Engaged','In Cold Outreach','Ready for Expert','Pitch Scheduled','Closed / Onboarding'];
    if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const clinic = db.prepare('SELECT * FROM clinics WHERE id = ?').get(req.params.id);
    if (!clinic) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'freelancer' && clinic.assigned_freelancer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.prepare("UPDATE clinics SET pipeline_status=?, updated_at=datetime('now') WHERE id=?")
      .run(status, req.params.id);

    db.prepare('INSERT INTO pipeline_events (clinic_id, changed_by, from_status, to_status, notes) VALUES (?,?,?,?,?)')
      .run(req.params.id, req.user.id, clinic.pipeline_status, status, notes || null);

    res.json({ success: true });
  });

  // PATCH /clinics/:id — general update (admin/expert only)
  router.patch('/:id', authenticate, requireRole('admin', 'expert'), (req, res) => {
    const fields = ['decision_maker_name','decision_maker_title','google_meet_link','proposal_doc_link','notes','assigned_freelancer_id','pitch_scheduled_at'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f}=?`); params.push(req.body[f]); }
    });
    if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
    params.push(req.params.id);
    db.prepare(`UPDATE clinics SET ${updates.join(',')}, updated_at=datetime('now') WHERE id=?`).run(...params);
    res.json({ success: true });
  });

  // GET /clinics/:id/history
  router.get('/:id/history', authenticate, (req, res) => {
    const events = db.prepare(`
      SELECT pe.*, u.name AS changed_by_name
      FROM pipeline_events pe JOIN users u ON pe.changed_by = u.id
      WHERE pe.clinic_id = ? ORDER BY pe.created_at DESC
    `).all(req.params.id);
    res.json(events);
  });

  return router;
};
