import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Team() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [freelancers, setFreelancers] = useState([]);

  useEffect(() => {
    if (user.role === 'freelancer') { navigate('/'); return; }
    api.get('/dashboard/freelancers').then(r => setFreelancers(r.data));
  }, []);

  return (
    <>
      <div className="page-header">
        <h1>Team & Freelancers</h1>
        <p>Manage and monitor freelancer performance across all assigned clinics</p>
      </div>

      <div className="section">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Freelancer</th>
                <th>Email</th>
                <th>Assigned Clinics</th>
                <th>Ready for Expert</th>
                <th>Pitched</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {freelancers.length === 0 ? (
                <tr><td colSpan={6} className="empty">No freelancers found</td></tr>
              ) : freelancers.map(f => (
                <tr key={f.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                        {f.name?.[0]?.toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600 }}>{f.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: 12 }}>{f.email}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent2)' }}>{f.assigned_clinics}</td>
                  <td style={{ fontWeight: 700, color: 'var(--success)' }}>{f.ready_count}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{f.pitched_count}</td>
                  <td>
                    <span className={`badge ${f.active ? 'badge-ready' : 'badge-discovered'}`}>
                      {f.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section" style={{ marginTop: 20 }}>
        <div className="section-title">🛑 MULE-Agent HITL Gates</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <HitlGate
            title="GATE #1 — Lead Distribution"
            description="50 clinics split across 5 freelancers (10 each). Assignments are round-robin by tier."
            status="approved"
          />
          <HitlGate
            title="GATE #2 — Expert Handoff Approval"
            description="When a clinic reaches 'Ready for Expert', approve to trigger Google Meet booking and proposal doc generation."
            status="pending"
          />
        </div>
      </div>
    </>
  );
}

function HitlGate({ title, description, status }) {
  const colors = { approved: 'var(--success)', pending: 'var(--warn)', blocked: 'var(--danger)' };
  return (
    <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '14px 18px', borderLeft: `3px solid ${colors[status]}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{title}</div>
        <span style={{ fontSize: 11, fontWeight: 700, color: colors[status], textTransform: 'uppercase' }}>{status}</span>
      </div>
      <div style={{ fontSize: 13, color: 'var(--muted)' }}>{description}</div>
    </div>
  );
}
