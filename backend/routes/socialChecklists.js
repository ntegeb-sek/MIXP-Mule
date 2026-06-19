const express = require('express');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

module.exports = (db) => {
  // GET /social-checklists/today — today's batch of 5 clinics for current freelancer
  router.get('/today', authenticate, (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const freelancerId = req.user.role === 'freelancer' ? req.user.id : (req.query.freelancer_id || req.user.id);

    // Get or create today's batch
    let batch = db.prepare(`
      SELECT sc.*, c.clinic_name, c.social_instagram, c.social_facebook, c.social_tiktok, c.location_address
      FROM social_checklists sc
      JOIN clinics c ON sc.clinic_id = c.id
      WHERE sc.freelancer_id = ? AND sc.batch_date = ?
    `).all(freelancerId, today);

    if (batch.length === 0) {
      // Pick 5 un-nurtured clinics assigned to this freelancer
      const candidates = db.prepare(`
        SELECT id FROM clinics
        WHERE assigned_freelancer_id = ?
        AND pipeline_status NOT IN ('Closed / Onboarding')
        AND id NOT IN (
          SELECT clinic_id FROM social_checklists
          WHERE freelancer_id = ? AND liked_commented=1 AND shared_content=1 AND dm_sent=1
        )
        ORDER BY RANDOM() LIMIT 5
      `).all(freelancerId, freelancerId);

      const insert = db.prepare(
        'INSERT OR IGNORE INTO social_checklists (clinic_id, freelancer_id, batch_date) VALUES (?,?,?)'
      );
      candidates.forEach(c => insert.run(c.id, freelancerId, today));

      batch = db.prepare(`
        SELECT sc.*, c.clinic_name, c.social_instagram, c.social_facebook, c.social_tiktok, c.location_address
        FROM social_checklists sc
        JOIN clinics c ON sc.clinic_id = c.id
        WHERE sc.freelancer_id = ? AND sc.batch_date = ?
      `).all(freelancerId, today);
    }

    res.json(batch);
  });

  // PATCH /social-checklists/:id — update checklist steps
  router.patch('/:id', authenticate, (req, res) => {
    const { liked_commented, shared_content, dm_sent } = req.body;
    const checklist = db.prepare('SELECT * FROM social_checklists WHERE id = ?').get(req.params.id);
    if (!checklist) return res.status(404).json({ error: 'Not found' });
    if (req.user.role === 'freelancer' && checklist.freelancer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const lc = liked_commented !== undefined ? (liked_commented ? 1 : 0) : checklist.liked_commented;
    const sc = shared_content  !== undefined ? (shared_content  ? 1 : 0) : checklist.shared_content;
    const dm = dm_sent         !== undefined ? (dm_sent         ? 1 : 0) : checklist.dm_sent;
    const completed = (lc && sc && dm) ? new Date().toISOString().split('T')[0] : null;

    db.prepare(`
      UPDATE social_checklists
      SET liked_commented=?, shared_content=?, dm_sent=?, completed_date=?
      WHERE id=?
    `).run(lc, sc, dm, completed, req.params.id);

    // Advance status to Socially Engaged if all 3 done
    if (lc && sc && dm) {
      const clinic = db.prepare('SELECT * FROM clinics WHERE id = ?').get(checklist.clinic_id);
      if (clinic && clinic.pipeline_status === 'Discovered') {
        db.prepare("UPDATE clinics SET pipeline_status='Socially Engaged', updated_at=datetime('now') WHERE id=?")
          .run(checklist.clinic_id);
        db.prepare('INSERT INTO pipeline_events (clinic_id, changed_by, from_status, to_status, notes) VALUES (?,?,?,?,?)')
          .run(checklist.clinic_id, req.user.id, 'Discovered', 'Socially Engaged', 'Social checklist completed');
      }
    }

    res.json({ success: true });
  });

  return router;
};
