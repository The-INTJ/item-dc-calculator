/**
 * SignedOutLanding - Landing experience for visitors who are not signed in
 */

import { AuthPrimaryAction, AdminOnlyLink } from '@/components/ui';

export default function SignedOutLanding() {
  return (
    <div className="contest-landing">
      <section className="contest-hero">
        <h1>Contest App</h1>
        <p>
          Score entries and follow the results as they come in.
          Sign in or create a profile to start rating entries right away.
        </p>
        <div className="contest-actions">
          <AuthPrimaryAction
            signedOutLabel="Sign in or create an account"
            signedOutHref="/onboard"
            className="button-primary"
            dataTestId="contest-auth-primary-action"
          />
          <AdminOnlyLink
            href="/admin"
            className="button-secondary"
            dataTestId="contest-admin-link"
          >
            Admin dashboard
          </AdminOnlyLink>
        </div>
      </section>
    </div>
  );
}
