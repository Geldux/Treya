'use client';
import { useActionState, useState } from 'react';
import { addTeamMember, updateTeamMember, removeTeamMember, resetTeamPassword, listTeam } from '@/app/admin/actions';
import { when } from './format';

export default function TeamManager({ me, initial }) {
  const [people, setPeople] = useState(initial);
  const [err, setErr] = useState('');
  const [state, add, pending] = useActionState(async (prev, form) => { const r = await addTeamMember(prev, form); if (r.ok) setPeople(await listTeam()); return r; }, null);
  const run = async (fn) => { setErr(''); const r = await fn(); if (!r.ok) setErr(r.error); setPeople(await listTeam()); return r; };
  return (
    <div className="a-page">
      <h1>Team</h1>
      <p className="a-sub">People who can sign in to this panel. <b>Owner</b> can do everything, including managing the team. <b>Editor</b> can change products, offers, photos and the website, but not the team.</p>
      {err && <p className="a-error" role="alert">{err}</p>}
      <ul className="a-plist">
        {people.map((p) => (
          <li key={p.id} className="a-prow">
            <div className="a-prow__main a-prow__main--text">
              <span><b>{p.name || p.email}{p.id === me.id && ' (you)'}</b><small>{p.email} · last sign in {p.last_login_at ? when(p.last_login_at) : 'never'}</small>
                <span className="a-row"><em className="a-pill">{p.role === 'owner' ? 'Owner' : 'Editor'}</em>{p.totp_enabled && <em className="a-pill a-pill--ok">2-step on</em>}{p.disabled && <em className="a-pill a-pill--warn">Access off</em>}{p.must_change_password && <em className="a-pill">Temporary password</em>}</span></span>
            </div>
            {p.id !== me.id && (
              <div className="a-prow__tools">
                <select aria-label="Role" value={p.role} onChange={(e) => run(() => updateTeamMember(p.id, { role: e.target.value }))}><option value="editor">Editor</option><option value="owner">Owner</option></select>
                <button className="a-btn a-btn--small" onClick={() => run(() => updateTeamMember(p.id, { disabled: !p.disabled }))}>{p.disabled ? 'Turn access on' : 'Turn access off'}</button>
                <button className="a-btn a-btn--small" onClick={async () => {
                  const pw = prompt(`New temporary password for ${p.email} (10 characters or more). They will be asked to change it.`);
                  if (pw) { const r = await run(() => resetTeamPassword(p.id, pw)); if (r.ok) alert('Password reset. Tell them the temporary password in person or by phone.'); }
                }}>Reset password</button>
                <button className="a-btn a-btn--small a-btn--quiet" onClick={() => confirm(`Remove ${p.email}? They will be signed out at once.`) && run(() => removeTeamMember(p.id))}>Remove</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <h2 className="a-h2">Give someone access</h2>
      <form action={add} className="a-fields a-card">
        <label className="a-field"><span>Name</span><input name="name" required /></label>
        <label className="a-field"><span>Email</span><input name="email" type="email" required autoCapitalize="none" /></label>
        <label className="a-field"><span>Role</span><select name="role" defaultValue="editor"><option value="editor">Editor</option><option value="owner">Owner</option></select></label>
        <label className="a-field"><span>Temporary password (10 characters or more)</span><input name="password" type="text" minLength={10} required autoComplete="off" /></label>
        <p className="a-help">Share the temporary password in person or by phone. They choose their own after signing in.</p>
        {state?.error && <p className="a-error" role="alert">{state.error}</p>}
        {state?.ok && <p className="a-ok" role="status">{state.message}</p>}
        <button className="a-btn a-btn--primary" disabled={pending}>{pending ? 'Adding…' : 'Give access'}</button>
      </form>
    </div>
  );
}
