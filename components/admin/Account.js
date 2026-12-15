'use client';
import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';
import { changePasswordAction, startTotp, confirmTotp, disableTotp, signOutEverywhere } from '@/app/admin/actions';

export default function Account({ me, first }) {
  const router = useRouter();
  const [pw, pwAction, pwPending] = useActionState(async (prev, form) => { const r = await changePasswordAction(prev, form); if (r.ok && first) router.replace('/admin'); return r; }, null);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState(null);
  const [totpOn, setTotpOn] = useState(me.totpEnabled);
  return (
    <div className="a-page">
      <h1>My account</h1>
      <p className="a-sub">{me.name} · {me.email} · {me.role === 'owner' ? 'Owner' : 'Editor'}</p>
      {first && <div className="a-notice">Please choose your own password before you continue.</div>}

      <h2 className="a-h2">Change password</h2>
      <form action={pwAction} className="a-fields a-card">
        <label className="a-field"><span>Current password</span><input name="current" type="password" autoComplete="current-password" required /></label>
        <label className="a-field"><span>New password (10 characters or more)</span><input name="next" type="password" autoComplete="new-password" minLength={10} required /></label>
        {pw?.error && <p className="a-error" role="alert">{pw.error}</p>}
        {pw?.ok && <p className="a-ok" role="status">{pw.message}</p>}
        <button className="a-btn a-btn--primary" disabled={pwPending}>{pwPending ? 'Saving…' : 'Change password'}</button>
      </form>

      {!first && <>
        <h2 className="a-h2">2-step sign in</h2>
        <div className="a-card a-fields">
          {totpOn ? (
            <>
              <p>2-step sign in is <b>on</b>. You need a code from your authenticator app each time you sign in.</p>
              <button className="a-btn" onClick={async () => { const p = prompt('Enter your password to turn off 2-step sign in'); if (!p) return; const r = await disableTotp(p); setMsg(r.ok ? { text: '2-step sign in is off.' } : { error: true, text: r.error }); if (r.ok) setTotpOn(false); }}>Turn off</button>
            </>
          ) : setup ? (
            <>
              <p>1. Open an authenticator app (Google Authenticator, Microsoft Authenticator or similar) and scan this code.</p>
              <div className="a-qr" dangerouslySetInnerHTML={{ __html: setup.qr }} />
              <p className="a-help">Can’t scan? Enter this key in the app: <code>{setup.secret.match(/.{1,4}/g).join(' ')}</code></p>
              <label className="a-field"><span>2. Enter the 6 digit code the app shows</span><input inputMode="numeric" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" /></label>
              <button className="a-btn a-btn--primary" onClick={async () => { const r = await confirmTotp(code); if (r.ok) { setTotpOn(true); setSetup(null); setMsg({ text: '2-step sign in is on. Other devices were signed out.' }); } else setMsg({ error: true, text: r.error }); }}>Turn on</button>
            </>
          ) : (
            <>
              <p>Adds a second check: after your password, you type a code from an app on your phone. Strongly suggested for owners.</p>
              <button className="a-btn a-btn--primary" onClick={async () => setSetup(await startTotp())}>Set up 2-step sign in</button>
            </>
          )}
          {msg && <p className={msg.error ? 'a-error' : 'a-ok'} role="status">{msg.text}</p>}
        </div>

        <h2 className="a-h2">Devices</h2>
        <div className="a-card a-fields">
          <p>Lost a phone, or signed in on a shared computer? Sign out everywhere, then sign in again here.</p>
          <form action={signOutEverywhere}><button className="a-btn">Sign out on all devices</button></form>
        </div>
      </>}
    </div>
  );
}
