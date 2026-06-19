const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

module.exports = (db) => {
  // GET /dashboard/summary — pipeline counts + KPIs
  router.get('/summary', authenticate, (req, res) => {
    const isFreelancer = req.user.role === 'freelancer';
    const fWhere = isFreelancer ? `AND c.assigned_freelancer_id = ${req.user.id}` : '';

    // Pipeline funnel counts
    const pipeline = db.prepare(`
      SELECT pipeline_status, COUNT(*) as count
      FROM clinics c WHERE 1=1 ${fWhere}
      GROUP BY pipeline_status
    `).all();

    // Tier breakdown
    const tiers = db.prepare(`
      SELECT clinic_tier, COUNT(*) as count
      FROM clinics c WHERE 1=1 ${fWhere}
      GROUP BY clinic_tier
    `).all();

    // Region breakdown
    const regions = db.prepare(`
      SELECT region, COUNT(*) as count
      FROM clinics c WHERE 1=1 ${fWhere}
      GROUP BY region ORDER BY count DESC
    `).all();

    // Calls last 7 days per day
    const callVolume = db.prepare(`
      SELECT cl.call_date, COUNT(*) as total,
        SUM(CASE WHEN cl.call_disposition='Ready for Expert' THEN 1 ELSE 0 END) as ready_count
      FROM call_logs cl
      ${isFreelancer ? `WHERE cl.freelancer_id = ${req.user.id}` : 'WHERE 1=1'}
      AND cl.call_date >= date('now','-6 days')
      GROUP BY cl.call_date ORDER BY cl.call_date ASC
    `).all();

    // Freelancer leaderboard (admin/expert only)
    let freelancerStats = [];
    if (!isFreelancer) {
      freelancerStats = db.prepare(`
        SELECT u.name,
          COUNT(DISTINCT cl.id) as total_calls,
          SUM(CASE WHEN cl.call_disposition='Ready for Expert' THEN 1 ELSE 0 END) as ready_calls,
          COUNT(DISTINCT sc.id) as social_tasks,
          SUM(CASE WHEN sc.liked_commented=1 AND sc.shared_content=1 AND sc.dm_sent=1 THEN 1 ELSE 0 END) as social_complete
        FROM users u
        LEFT JOIN call_logs cl ON cl.freelancer_id = u.id AND cl.call_date >= date('now','-30 days')
        LEFT JOIN social_checklists sc ON sc.freelancer_id = u.id AND sc.batch_date >= date('now','-30 days')
        WHERE u.role = 'freelancer' AND u.active = 1
        GROUP BY u.id ORDER BY total_calls DESC
      `).all();
    }

    // KPI: Bottleneck - avg hours from Ready for Expert to Pitch Scheduled
    const bottleneck = db.prepare(`
      SELECT AVG(
        (julianday(ps.created_at) - julianday(rfe.created_at)) * 24
      ) as avg_hours
      FROM pipeline_events rfe
      JOIN pipeline_events ps ON ps.clinic_id = rfe.clinic_id
        AND ps.to_status = 'Pitch Scheduled'
        AND ps.created_at > rfe.created_at
      WHERE rfe.to_status = 'Ready for Expert'
    `).get();

    // KPI: Pipeline velocity - avg days Discovered -> Pitch Scheduled
    const velocity = db.prepare(`
      SELECT AVG(
        julianday(ps.created_at) - julianday(disc.created_at)
      ) as avg_days
      FROM pipeline_events disc
      JOIN pipeline_events ps ON ps.clinic_id = disc.clinic_id
        AND ps.to_status = 'Pitch Scheduled'
      WHERE disc.to_status = 'Discovered' OR disc.from_status IS NULL
    `).get();

    res.json({ pipeline, tiers, regions, callVolume, freelancerStats, bottleneck, velocity });
  });

  // GET /dashboard/freelancers — list freelancers with stats (admin only)
  router.get('/freelancers', authenticate, requireRole('admin', 'expert'), (req, res) => {
    const freelancers = db.prepare(`
      SELECT u.id, u.name, u.email, u.active,
        COUNT(DISTINCT c.id) as assigned_clinics,
        SUM(CASE WHEN c.pipeline_status='Ready for Expert' THEN 1 ELSE 0 END) as ready_count,
        SUM(CASE WHEN c.pipeline_status='Pitch Scheduled' THEN 1 ELSE 0 END) as pitched_count
      FROM users u
      LEFT JOIN clinics c ON c.assigned_freelancer_id = u.id
      WHERE u.role = 'freelancer'
      GROUP BY u.id
    `).all();
    res.json(freelancers);
  });

  return router;
};
