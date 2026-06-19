const STATUS_CLASS = {
  'Discovered':          'badge-discovered',
  'Socially Engaged':    'badge-socially',
  'In Cold Outreach':    'badge-outreach',
  'Ready for Expert':    'badge-ready',
  'Pitch Scheduled':     'badge-scheduled',
  'Closed / Onboarding': 'badge-closed',
};

const TIER_CLASS = {
  'Top':      'badge-top',
  'Mid':      'badge-mid',
  'Regional': 'badge-regional',
  'Hospital': 'badge-hospital',
};

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] || 'badge-discovered'}`}>{status}</span>;
}

export function TierBadge({ tier }) {
  return <span className={`badge ${TIER_CLASS[tier] || 'badge-mid'}`}>{tier}</span>;
}
