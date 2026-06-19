import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import { StatusBadge, TierBadge } from '../components/PipelineBadge';

const DISPOSITIONS = ['No Answer','Left Message','Not Interested','Follow-up Needed','Ready for Expert'];
const STATUSES = ['Discovered','Socially Engaged','In Cold Outreach','Ready for Expert','Pitch Scheduled','Closed / Onboarding'];

export default function ClinicDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clinic, setClinic] = useState(null);
  const [calls, setCalls] = useState([]);
  const [history, setHistory] = useState([]);
  const [callForm, setCallForm] = useState({ call_disposition: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [c, cl, h] = await Promise.all([
      api.get(`/clinics/${id}`),
      api.get(`/call-logs?clinic_id=${id}`),
      api.get(`/clinics/${id}/history`),
    ]);
    setClinic(c.data); setCalls(cl.data); setHistory(h.data);
  };

  useEffect(() => { load(); }, [id]);

  async function logCall(e) {
    e.preventDefault();
    if (!callForm.call_disposition) return;
    setSaving(true); setMsg('');
    try {
      await api.post('/call-logs', { clinic_id: Number(id), ...callForm });
      setCallForm({ call_disposition: '', notes: '' });
      setMsg('Call logged!');
      await load();
    } catch { setMsg('Error saving.'); }
    setSaving(false);
  }

  async function updateStatus(status) {
    await api.patch(`/clinics/${id}/status`, { status });
    await load();
  }

  if (!clinic) return <div className="loading">Loading clinic…</div>;

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/clinics')}>← Back to Clinics</button>
      </div>

      {/* Header */}
      <div className="section" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>{clinic.clinic_name}</h1>
              {clinic.branch_label && <span style={{ fontSize: 13, color: 'var(--muted)' }}>· {clinic.branch_label}</span>}
              <TierBadge tier={clinic.clinic_tier} />
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: 'var(--muted)' }}>{clinic.location_address}</div>
            <div style={{ marginTop: 4 }}><span className="partner-tag">{clinic.partner_brand}</span></div>
          </div>
          <StatusBadge status={clinic.pipeline_status} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 16, marginTop: 20 }}>
          <InfoItem label="Primary Phone" value={clinic.phone_primary} />
          <InfoItem label="Secondary Phone" value={clinic.phone_secondary} />
          <InfoItem label="Email" value={clinic.email} />
          <InfoItem label="Region" value={clinic.region} />
          <InfoItem label="Imaging Setup" value={clinic.imaging_setup} />
          <InfoItem label="Decision Maker" value={clinic.decision_maker_name ? `${clinic.decision_maker_name} (${clinic.decision_maker_title})` : null} />
          <InfoItem label="Assigned To" value={clinic.freelancer_name} />
          {clinic.google_meet_link && <InfoItem label="Google Meet" value={<a href={clinic.google_meet_link} target="_blank" style={{ color: 'var(--accent)' }}>Open Meet ↗</a>} />}
          {clinic.proposal_doc_link && <InfoItem label="Proposal Doc" value={<a href={clinic.proposal_doc_link} target="_blank" style={{ color: 'var(--accent)' }}>Open Doc ↗</a>} />}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Call logger */}
        <div>
          <div className="call-form">
            <div className="section-title" style={{ marginBottom: 14 }}>📞 Log a Call</div>
            {msg && <div style={{ marginBottom: 10, fontSize: 13, color: msg.startsWith('Error') ? 'var(--danger)' : 'var(--success)' }}>{msg}</div>}
            <form onSubmit={logCall}>
              <div className="form-group">
                <label>Call Disposition</label>
                <select required value={callForm.call_disposition} onChange={e => setCallForm(f => ({ ...f, call_disposition: e.target.value }))}>
                  <option value="">— Select outcome —</option>
                  {DISPOSITIONS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea placeholder="Conversation notes…" value={callForm.notes} onChange={e => setCallForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Log Call'}
              </button>
            </form>
          </div>

          {/* Pipeline status change (admin/expert only) */}
          {(user.role === 'admin' || user.role === 'expert') && (
            <div className="section">
              <div className="section-title">🔄 Move Pipeline Stage</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STATUSES.map(s => (
                  <button
                    key={s}
                    className={`btn btn-sm ${clinic.pipeline_status === s ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => updateStatus(s)}
                    style={{ fontSize: 11 }}
                  >{s}</button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Call history */}
        <div className="section">
          <div className="section-title">📋 Call History ({calls.length})</div>
          {calls.length === 0 ? <div className="empty">No calls logged yet</div> : calls.map(c => (
            <div key={c.id} className="call-history-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <DispositionTag d={c.call_disposition} />
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{c.call_date} · {c.freelancer_name}</span>
              </div>
              {c.notes && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{c.notes}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Pipeline history */}
      <div className="section">
        <div className="section-title">🕐 Pipeline History</div>
        {history.length === 0 ? <div className="empty">No status changes recorded yet</div> : history.map(h => (
          <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
            <span style={{ color: 'var(--muted)', fontSize: 11, minWidth: 80 }}>{h.created_at.slice(0,10)}</span>
            {h.from_status && <><span style={{ color: 'var(--muted)' }}>{h.from_status}</span><span>→</span></>}
            <span style={{ color: 'var(--accent)' }}>{h.to_status}</span>
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>by {h.changed_by_name}</span>
            {h.notes && <span style={{ color: 'var(--muted)', fontSize: 12, marginLeft: 'auto' }}>{h.notes}</span>}
          </div>
        ))}
      </div>
    </>
  );
}

function InfoItem({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13.5 }}>{value}</div>
    </div>
  );
}

function DispositionTag({ d }) {
  const colors = {
    'No Answer':        '#64748b',
    'Left Message':     '#06b6d4',
    'Not Interested':   '#ef4444',
    'Follow-up Needed': '#f59e0b',
    'Ready for Expert': '#22c55e',
  };
  return <span style={{ background: `${colors[d]}22`, color: colors[d], borderRadius: 10, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>{d}</span>;
}
