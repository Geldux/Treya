import { requireAdmin } from '@/lib/server/auth';
import { usageStats } from '@/app/admin/actions';

// Free plan sizes this site runs on. If the plans change, update these numbers.
const DB_LIMIT = 1024 ** 3; // Neon free plan: 1 GB per project
// Photo space: on our own server, the space set aside for uploads (PHOTO_STORAGE_GB, default 10);
// on Vercel, Blob's free 1 GB.
const PHOTO_LIMIT = process.env.UPLOAD_DIR ? (Number(process.env.PHOTO_STORAGE_GB) || 10) * 1024 ** 3 : 1024 ** 3;

const mb = (b) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${Math.max(0.1, b / 1024 ** 2).toFixed(1)} MB`);

function Meter({ label, used, limit, note }) {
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
  const photosLeft = Math.max(0, Math.floor((PHOTO_LIMIT - s.photos.bytes) / avgPhoto));
  return (
    <div className="a-page">
      <h1>Usage and limits</h1>
      <p className="a-sub">The site runs on free plans. These are the parts that can fill up.</p>

      <div className="a-tiles">
        <div className="a-tile"><b>{s.products.live}</b><span>Products on the site</span><small>{s.products.hidden} hidden · {s.products.archived} archived</small></div>
        <div className="a-tile"><b>{s.photos.count}</b><span>Photos uploaded</span><small>About {photosLeft.toLocaleString('en-IN')} more fit</small></div>
        <div className="a-tile"><b>{s.offers.n}</b><span>Offers</span><small>{s.offers.codes} with a coupon code</small></div>
        <div className="a-tile"><b>{s.team}</b><span>People with access</span></div>
      </div>

      <Meter label="Photo storage" used={s.photos.bytes} limit={PHOTO_LIMIT} note="Uploads are shrunk before saving, so most photos take 100 to 400 KB." />
      <Meter label="Database" used={s.databaseBytes} limit={DB_LIMIT} note="Holds products, offers, website text, accounts and the activity log." />

      <h2 className="a-h2">Good to know</h2>
      <div className="a-card a-fields">
        <p><b>Products:</b> there is no fixed limit. The shop stays quick with a few hundred products on the site at once. Archive products you no longer sell.</p>
        <p><b>Photos:</b> the site’s own photos don’t count towards photo storage. Delete uploads you no longer use to free space.</p>
        <p><b>Visitors:</b> pages are kept ready and served from a fast worldwide network, so busy days don’t slow the site down. Monthly visitor allowances depend on the hosting plan and are listed in the handover notes.</p>
        <p><b>Admin speed:</b> to stay free, the database sleeps after 5 quiet minutes. The first admin page after a break can take a second or two longer.</p>
      </div>
    </div>
  );
}
