'use client';
import { useActionState } from 'react';
import { loginAction, loginCodeAction } from '@/app/admin/actions';
import Turnstile from './Turnstile';

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  const [codeState, codeAction, codePending] = useActionState(loginCodeAction, null);
  const needCode = state?.step === 'code';
  return (
    <div className="a-auth">
      <div className="a-card">
        <img src="/images/treya-logo-mark.webp" alt="Treya" className="a-auth__logo" />
        <h1>Sign in</h1>
        {!needCode ? (
          <form action={action} className="a-fields">
            <input type="text" name="tr_hp_9" tabIndex={-1} autoComplete="off" aria-hidden="true" className="a-hp" defaultValue="" />
            <label className="a-field"><span>Email</span><input name="email" type="email" autoComplete="username" required autoCapitalize="none" /></label>
            <label className="a-field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
            <Turnstile resetKey={state} />
            {state?.error && <p className="a-error" role="alert">{state.error}</p>}
            <button className="a-btn a-btn--primary a-btn--block" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
            <p className="a-help">Forgot your password? Ask the owner to set a new one for you in Team.</p>
          </form>
        ) : (
          <form action={codeAction} className="a-fields">
            <p>Open your authenticator app and enter the 6 digit code for Treya admin.</p>
            <label className="a-field"><span>Code</span><input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus /></label>
            {codeState?.error && <p className="a-error" role="alert">{codeState.error}</p>}
            <button className="a-btn a-btn--primary a-btn--block" disabled={codePending}>{codePending ? 'Checking…' : 'Continue'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
