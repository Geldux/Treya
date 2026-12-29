import { requireAdmin } from '@/lib/server/auth';
import { usageStats } from '@/app/admin/actions';

// Quotas are optional and must match the purchased plan; do not guess the host's capacity.
const limitOf = (v) => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) * 1024 ** 2 : null;
const DB_LIMIT = limitOf(process.env.TREYA_DB_LIMIT_MB);
const PHOTO_LIMIT = limitOf(process.env.TREYA_MEDIA_LIMIT_MB);

const mb = (b) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${Math.max(0.1, b / 1024 ** 2).toFixed(1)} MB`);

function Meter({ label, used, limit, note }) {
  if (!limit) return <div className="a-card a-fields"><b>{label}</b><small>{mb(used)} recorded. Quota not configured. {note}</small></div>;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const tone = pct >= 85 ? 'a-meter--bad' : pct >= 60 ? 'a-meter--warn' : '';
  return (
    <div className="a-card a-fields">
      <b>{label}</b>
      <div className={`a-meter ${tone}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}><span style={{ width: `${Math.max(pct, 1)}%` }} /></div>
      <small>{mb(used)} of {mb(limit)} used ({pct}%). {note}</small>
    </div>
  );
}

export default async function Usage() {
  await requireAdmin();
  const s = await usageStats();
  const avgPhoto = s.photos.count ? s.photos.bytes / s.photos.count : 250 * 1024;
  const local = Boolean(process.env.TREYA_MEDIA_DIR);
  const managedBytes = local ? s.photos.localBytes : s.photos.legacyBytes;
  const photosLeft = PHOTO_LIMIT ? Math.max(0, Math.floor((PHOTO_LIMIT - managedBytes) / avgPhoto)) : null;
  return (
    <div className="a-page">
      <h1>Usage and limits</h1>
      <p className="a-sub">Track recorded storage, products and team access. Quotas depend on the hosting and database plans.</p>

      <div className="a-tiles">
        <div className="a-tile"><b>{s.products.live}</b><span>Products on the site</span><small>{s.products.hidden} hidden · {s.products.archived} archived</small></div>
        <div className="a-tile"><b>{s.photos.count}</b><span>Photos uploaded</span>{photosLeft !== null && <small>About {photosLeft.toLocaleString('en-IN')} more fit</small>}</div>
        <div className="a-tile"><b>{s.offers.n}</b><span>Offers</span><small>{s.offers.codes} with a coupon code</small></div>
        <div className="a-tile"><b>{s.team}</b><span>People with access</span></div>
      </div>

      <Meter label="Photo storage" used={managedBytes} limit={PHOTO_LIMIT} note={local ? "Local uploads are compressed. Legacy remote photos: " + mb(s.photos.legacyBytes) + "." : "Uploads are compressed; built-in images are excluded."} />
      <Meter label="Database" used={s.databaseBytes} limit={DB_LIMIT} note="Holds products, offers, website text, accounts and the activity log." />

      <h2 className="a-h2">Good to know</h2>
      <div className="a-card a-fields">
        <p><b>Products:</b> there is no fixed limit. The shop stays quick with a few hundred products on the site at once. Archive products you no longer sell.</p>
        <p><b>Photos:</b> the site’s own photos don’t count towards photo storage. Delete uploads you no longer use to free space.</p>
        <p><b>Visitors:</b> the site caches its catalog and resizes images. Actual capacity depends on the host and measured traffic. Monthly visitor allowances depend on the hosting plan and are listed in the handover notes.</p>
        <p><b>Admin speed:</b> the first request after an idle database may take longer.</p>
      </div>
    </div>
  );
}
