import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from 'recharts';
import api from '../api';
import { useAuth } from '../AuthContext';

const STATUS_ORDER = ['Discovered','Socially Engaged','In Cold Outreach','Ready for Expert','Pitch Scheduled','Closed / Onboarding'];
const STATUS_COLORS = ['#64748b','#06b6d4','#f59e0b','#22c55e','#3b82f6','#a78bfa'];
const TIER_COLORS = { Top: '#f87171', Mid: '#fbbf24', Regional: '#4ade80', Hospital: '#60a5fa' };

const DARK_TOOLTIP = { contentStyle: { background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8, fontSize: 12 }, labelStyle: { color: '#e2e8f0' } };

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/summary').then(r => setData(r.data));
  }, []);

  if (!data) return <div className="loading">Loading dashboard…</div>;

  const pipelineMap = Object.fromEntries(data.pipeline.map(p => [p.pipeline_status, p.count]));
  const total = data.pipeline.reduce((s, p) => s + p.count, 0);

  const callData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split('T')[0];
    const found = data.callVolume.find(c => c.call_date === key);
    return { date: key.slice(5), total: found?.total || 0, ready: found?.ready_count || 0 };
  });

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Uganda dental sector — pipeline overview for {user?.role === 'freelancer' ? 'your assigned clinics' : 'all 50 clinics'}</p>
      </div>

      {/* Pipeline funnel */}
      <div className="section">
        <div className="section-title">📈 Pipeline Funnel <span style={{ fontWeight: 400, fontSize: 12, color: '#94a3b8' }}>({total} total)</span></div>
        <div className="funnel">
          {STATUS_ORDER.map((s, i) => (
            <div key={s} className="funnel-stage">
              <div className="count" style={{ color: STATUS_COLORS[i] }}>{pipelineMap[s] || 0}</div>
              <div className="label">{s}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* KPI cards */}
        <div className="section" style={{ margin: 0 }}>
          <div className="section-title">⏱️ KPI Metrics</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Bottleneck: Ready → Pitch Scheduled</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--warn)', marginTop: 4 }}>
                {data.bottleneck?.avg_hours != null ? `${data.bottleneck.avg_hours.toFixed(1)}h avg` : 'No data yet'}
              </div>
            </div>
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Pipeline Velocity: Discovered → Pitch</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                {data.velocity?.avg_days != null ? `${data.velocity.avg_days.toFixed(1)} days avg` : 'No data yet'}
              </div>
            </div>
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Clinics Ready for Expert</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--success)', marginTop: 4 }}>
                {pipelineMap['Ready for Expert'] || 0}
              </div>
            </div>
          </div>
        </div>

        {/* Tier breakdown */}
        <div className="section" style={{ margin: 0 }}>
          <div className="section-title">🏥 Clinic Tiers</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={data.tiers} dataKey="count" nameKey="clinic_tier" cx="50%" cy="50%" outerRadius={75} label={({ clinic_tier, count }) => `${clinic_tier} (${count})`} labelLine={false}>
                {data.tiers.map((entry, i) => (
                  <Cell key={i} fill={TIER_COLORS[entry.clinic_tier] || '#64748b'} />
                ))}
              </Pie>
              <Tooltip {...DARK_TOOLTIP} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Call volume chart */}
      <div className="section" style={{ marginBottom: 20 }}>
        <div className="section-title">📞 Call Volume — Last 7 Days</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={callData}>
            <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
            <Tooltip {...DARK_TOOLTIP} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="total" name="Total Calls" fill="#3b82f6" radius={[4,4,0,0]} />
            <Bar dataKey="ready" name="Ready for Expert" fill="#22c55e" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Freelancer leaderboard (admin/expert only) */}
      {data.freelancerStats?.length > 0 && (
        <div className="section">
          <div className="section-title">👥 Freelancer Activity — Last 30 Days</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Freelancer</th>
                  <th>Calls Made</th>
                  <th>Ready for Expert</th>
                  <th>Conv. Rate</th>
                  <th>Social Tasks</th>
                  <th>Social Complete</th>
                </tr>
              </thead>
              <tbody>
                {data.freelancerStats.map((f, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{f.name}</td>
                    <td>{f.total_calls}</td>
                    <td style={{ color: 'var(--success)' }}>{f.ready_calls}</td>
                    <td>{f.total_calls > 0 ? ((f.ready_calls / f.total_calls) * 100).toFixed(0) + '%' : '—'}</td>
                    <td>{f.social_tasks}</td>
                    <td style={{ color: 'var(--accent2)' }}>{f.social_complete}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Region breakdown */}
      <div className="section">
        <div className="section-title">🌍 Clinics by Region</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {data.regions.map(r => (
            <div key={r.region} style={{ background: 'var(--surface2)', borderRadius: 8, padding: '10px 16px', minWidth: 100 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent2)' }}>{r.count}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.region}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
