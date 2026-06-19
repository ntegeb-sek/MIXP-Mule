import { useState, useEffect } from 'react';
import api from '../api';

const STEPS = [
  { key: 'liked_commented', label: 'Like & Comment on their most recent post' },
  { key: 'shared_content',  label: 'Share MIXP/MediCloudOne content and tag clinic' },
  { key: 'dm_sent',         label: 'Send DM with the MediCloudOne hook message' },
];

export default function SocialChecklist() {
  const [batch, setBatch] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => api.get('/social-checklists/today').then(r => { setBatch(r.data); setLoading(false); });

  useEffect(() => { load(); }, []);

  async function toggle(checklistId, key, current) {
    await api.patch(`/social-checklists/${checklistId}`, { [key]: !current });
    load();
  }

  const completed = batch.filter(b => b.liked_commented && b.shared_content && b.dm_sent).length;

  return (
    <>
      <div className="page-header">
        <h1>Social Media Checklist</h1>
        <p>Today's batch of 5 target clinics — TikTok · Instagram · Facebook</p>
      </div>

      <div className="section" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: completed === 5 ? 'var(--success)' : 'var(--accent)' }}>
              {completed} / {batch.length}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>clinics fully nurtured today</div>
          </div>
          <div style={{ flex: 1, height: 8, background: 'var(--surface2)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--success)', borderRadius: 4, width: `${batch.length ? (completed / batch.length) * 100 : 0}%`, transition: 'width .3s' }} />
          </div>
          {completed === batch.length && batch.length > 0 && (
            <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: 14 }}>✅ All done today!</span>
          )}
        </div>
      </div>

      {loading ? <div className="loading">Loading today's batch…</div> :
        batch.length === 0 ? <div className="empty" style={{ paddingTop: 60 }}>No clinics in today's batch yet. Check back tomorrow.</div> :
        batch.map(item => {
          const allDone = item.liked_commented && item.shared_content && item.dm_sent;
          return (
            <div key={item.id} className="checklist-card" style={{ opacity: allDone ? 0.7 : 1 }}>
              <div className="checklist-header">
                <div>
                  <div className="checklist-name">{item.clinic_name}</div>
                  <div className="checklist-location">{item.location_address}</div>
                  <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {item.social_instagram && <SocialLink platform="Instagram" handle={item.social_instagram} />}
                    {item.social_facebook  && <SocialLink platform="Facebook"  handle={item.social_facebook} />}
                    {item.social_tiktok    && <SocialLink platform="TikTok"    handle={item.social_tiktok} />}
                  </div>
                </div>
                {allDone
                  ? <span className="completed-badge">✓ Nurtured</span>
                  : <span style={{ fontSize: 11, color: 'var(--muted)' }}>{[item.liked_commented, item.shared_content, item.dm_sent].filter(Boolean).length}/3 done</span>
                }
              </div>
              <div className="steps">
                {STEPS.map(step => (
                  <div key={step.key} className={`step${item[step.key] ? ' done' : ''}`}>
                    <input
                      type="checkbox"
                      id={`${item.id}-${step.key}`}
                      checked={!!item[step.key]}
                      onChange={() => toggle(item.id, step.key, item[step.key])}
                    />
                    <label htmlFor={`${item.id}-${step.key}`}>{step.label}</label>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      }
    </>
  );
}

function SocialLink({ platform, handle }) {
  const icons = { Instagram: '📸', Facebook: '👥', TikTok: '🎵' };
  return (
    <span style={{ fontSize: 11, background: 'var(--surface2)', padding: '2px 8px', borderRadius: 10, color: 'var(--muted)' }}>
      {icons[platform]} {handle}
    </span>
  );
}
