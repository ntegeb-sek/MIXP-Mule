import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { StatusBadge, TierBadge } from '../components/PipelineBadge';

const STATUSES = ['','Discovered','Socially Engaged','In Cold Outreach','Ready for Expert','Pitch Scheduled','Closed / Onboarding'];
const TIERS = ['','Top','Mid','Regional','Hospital'];
const REGIONS = ['','Kampala','Entebbe','Jinja','Mbarara','Gulu','Arua','Mbale','Fort Portal','Nebbi'];

export default function Clinics() {
  const navigate = useNavigate();
  const [clinics, setClinics] = useState([]);
  const [filters, setFilters] = useState({ status: '', region: '', tier: '', search: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.region) params.set('region', filters.region);
    if (filters.tier)   params.set('tier', filters.tier);
    if (filters.search) params.set('search', filters.search);
    api.get(`/clinics?${params}`).then(r => { setClinics(r.data); setLoading(false); });
  }, [filters]);

  const set = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  return (
    <>
      <div className="page-header">
        <h1>Leads & Clinics</h1>
        <p>All 50 target dental clinics — MIXP Uganda ICP</p>
      </div>

      <div className="section">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
            <span>🔍</span>
            <input placeholder="Search clinic name or address…" value={filters.search} onChange={e => set('search', e.target.value)} />
          </div>
          <select className="filter-select" value={filters.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
          <select className="filter-select" value={filters.tier} onChange={e => set('tier', e.target.value)}>
            {TIERS.map(t => <option key={t} value={t}>{t || 'All Tiers'}</option>)}
          </select>
          <select className="filter-select" value={filters.region} onChange={e => set('region', e.target.value)}>
            {REGIONS.map(r => <option key={r} value={r}>{r || 'All Regions'}</option>)}
          </select>
        </div>

        {loading ? <div className="loading">Loading…</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Clinic</th>
                  <th>Location</th>
                  <th>Tier</th>
                  <th>Imaging</th>
                  <th>Freelancer</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {clinics.length === 0 ? (
                  <tr><td colSpan={7} className="empty">No clinics match your filters</td></tr>
                ) : clinics.map(c => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/clinics/${c.id}`)}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.clinic_name}</div>
                      {c.branch_label && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.branch_label}</div>}
                    </td>
                    <td style={{ maxWidth: 180 }} className="truncate">
                      <div className="truncate">{c.region}</div>
                      <div className="truncate text-sm text-muted">{c.location_address}</div>
                    </td>
                    <td><TierBadge tier={c.clinic_tier} /></td>
                    <td style={{ fontSize: 12 }}>{c.imaging_setup}</td>
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>{c.freelancer_name || '—'}</td>
                    <td><StatusBadge status={c.pipeline_status} /></td>
                    <td><button className="btn btn-outline btn-sm" onClick={e => { e.stopPropagation(); navigate(`/clinics/${c.id}`); }}>View →</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ marginTop: 12, fontSize: 12, color: 'var(--muted)' }}>{clinics.length} clinics shown</div>
      </div>
    </>
  );
}
