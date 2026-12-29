'use client';
import { useActionState } from 'react';
import { setupOwnerAction } from '@/app/admin/actions';
import Turnstile from './Turnstile';

export default function SetupForm({ enabled }) {
  const [state, action, pending] = useActionState(setupOwnerAction, null);
  return (
    <div className="a-auth">
      <div className="a-card">
        <img src="/images/treya-logo-mark.webp" alt="Treya" className="a-auth__logo" />
        <h1>Create the owner account</h1>
        {!enabled ? <p>Setup is switched off. A setup code has to be added in the hosting settings first.</p> : (
          <form action={action} className="a-fields">
            <input type="text" name="tr_hp_9" tabIndex={-1} autoComplete="off" aria-hidden="true" className="a-hp" defaultValue="" />
            <p className="a-help">This works once. After the owner account exists, this page closes and everyone else is added from Team.</p>
            <label className="a-field"><span>Setup code</span><input name="code" type="password" autoComplete="off" required /></label>
            <label className="a-field"><span>Your name</span><input name="name" autoComplete="name" required /></label>
            <label className="a-field"><span>Email</span><input name="email" type="email" autoComplete="username" required autoCapitalize="none" /></label>
            <label className="a-field"><span>Choose a password (10 characters or more)</span><input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
            <Turnstile resetKey={state} />
            {state?.error && <p className="a-error" role="alert">{state.error}</p>}
            <button className="a-btn a-btn--primary a-btn--block" disabled={pending}>{pending ? 'Creating…' : 'Create owner account'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
