<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Site copy and business facts live in `src/content/site.ts`; pages and `src/components/site/*` render from it, so a fact changes in one place.
- Missing business information is rendered with `<Missing>`; `SITE_IS_DRAFT` drives the draft banner and the noindex tag, so both follow one flag.
- The consultation form validates with `src/lib/contact-schema.ts` on both client and server, so the "never send secrets" rule cannot be bypassed.
- The client area lives under `src/routes/_authenticated/portal/`; it loads everything through `portalQuery` in `src/lib/portal-data.ts` and pages read it with `usePortal()`, so sample mode swaps the data in one place.
- Clients only ever read their own rows: every client table policy checks the owner and the legacy-named `public.mfa_satisfied()`, which now requires a confirmed email address rather than two-factor authentication; status, case officer, next steps and invoices are writable by the service role only, so the UI can never show progress the team did not record.
- Sample data in the client area is offered only while `SITE_IS_DRAFT` is true and always under a visible "Sample data" label.
- The admin dashboard lives under `src/routes/_authenticated/admin/`; every read and change goes through `src/lib/admin.functions.ts` behind `requireAdmin`, which asks the database (`is_admin()`: admin role and a confirmed email address; two-factor is not required for admin access), so no screen is the only protection.
- Admin changes call `logged()` so the sealed, append-only `admin_audit_log` is written before anything changes; sensitive actions carry a reason of at least 10 characters.
- There is one administrator and no staff roles; admin access is never granted from the app, only by setting `admin_config.admin_email` in the backend.
