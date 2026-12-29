import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";

import { AdminTitle, BackLink, Badge, Card, DataState, Empty, ReasonDialog, inputClass } from "@/components/admin/ui";
import { ServiceFeeCard } from "@/components/admin/ServiceFeeCard";
import { Button } from "@/components/ui/button";
import { CountryField } from "@/components/portal/CountryField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { sampleUser } from "@/lib/admin-sample";
import { USER_STATUS_LABELS, type UserDetail } from "@/lib/admin-types";
import { adminGetUser, adminUpdateUser, adminUserAction } from "@/lib/admin.functions";
import { statusLabel } from "@/lib/claim-schema";
import { formatDate, formatDateTime } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/users/$userId")({
  head: () => ({ meta: [{ title: "Client | Fundora Recovery admin" }] }),
  component: UserPage,
});

function UserPage() {
  const { userId } = Route.useParams();
  const load = useServerFn(adminGetUser);
  const query = useAdminQuery<UserDetail | null>(["user", userId], () => load({ data: { userId } }), () => sampleUser(userId));

  return (
    <>
      <BackLink to="/admin/users" label="Users" />
      <DataState query={query}>
        {(user) =>
          user ? <UserView user={user} /> : <Empty title="Client not found" body="This account may have been deleted." />
        }
      </DataState>
    </>
  );
}

function UserView({ user }: { user: UserDetail }) {
  const { isSample } = useAdmin();
  const navigate = Route.useNavigate();
  const save = useServerFn(adminUpdateUser);
  const act = useServerFn(adminUserAction);
  const { run, busy } = useAdminAction();
  const [fullName, setFullName] = useState(user.full_name);
  const [phone, setPhone] = useState(user.phone);
  const [country, setCountry] = useState(user.country);

  useEffect(() => {
    setFullName(user.full_name);
    setPhone(user.phone);
    setCountry(user.country);
  }, [user.full_name, user.phone, user.country]);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(() => save({ data: { userId: user.id, fullName, phone, country } }), "Client details saved.");
  }

  const action = (name: "approve" | "suspend" | "reactivate" | "reset_link" | "approve_deletion" | "decline_deletion", done: string) =>
    (reason: string) => run(() => act({ data: { userId: user.id, action: name, reason } }), done);

  return (
    <>
      <AdminTitle title={user.full_name || "Name not given"} intro={user.email} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-6">
          <Card title="Account">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <Badge tone={user.status === "active" ? "good" : user.status === "suspended" ? "bad" : "warn"}>
                    {USER_STATUS_LABELS[user.status]}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Date joined</dt>
                <dd className="mt-1 font-medium">{formatDate(user.created_at)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Last sign-in</dt>
                <dd className="mt-1 font-medium">{user.last_sign_in_at ? formatDateTime(user.last_sign_in_at) : "Never"}</dd>
              </div>
              {user.status === "pending_approval" ? (
                <div className="sm:col-span-2 rounded-lg bg-notice p-3 text-[0.95rem] font-medium text-notice-foreground">
                  This client is waiting for administrator approval before they can access their profile.
                </div>
              ) : null}
              {user.suspended_reason ? (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-muted-foreground">Reason for suspension</dt>
                  <dd className="mt-1 font-medium">{user.suspended_reason}</dd>
                </div>
              ) : null}
            </dl>
          </Card>

          <Card title="Edit details" description="The email address is the client's sign-in and cannot be changed here.">
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="user-name" className="font-semibold">
                  Full name
                </Label>
                <Input id="user-name" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputClass} mt-2`} />
              </div>
              <div>
                <Label htmlFor="user-phone" className="font-semibold">
                  Phone
                </Label>
                <Input id="user-phone" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputClass} mt-2`} />
              </div>
              <div>
                <CountryField id="user-country" value={country} onChange={setCountry} disabled={isSample || busy} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy}>
                  Save details
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Cases">
            {user.cases.length === 0 ? (
              <Empty title="No cases" body="This client has not submitted a claim." />
            ) : (
              <ul className="divide-y">
                {user.cases.map((item) => (
                  <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link
                        to="/admin/cases/$caseId"
                        params={{ caseId: item.id }}
                        className="font-semibold text-teal-deep underline-offset-4 hover:underline"
                      >
                        {item.reference}
                      </Link>
                      <p className="text-sm text-muted-foreground">{item.scam_type}</p>
                    </div>
                    <Badge>{statusLabel(item.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <ServiceFeeCard
            fixedUserId={user.id}
            initialFee={user.service_fee}
            fixedUserSummary={{
              name: user.full_name || "Name not given",
              email: user.email,
              country: user.country || "Not provided",
              status: user.status,
            }}
          />
        </div>

        <div className="space-y-6">
          <Card title="Account actions" description="Each action asks for a reason and is recorded in the audit log.">
            <div className="flex flex-col items-start gap-3">
              {user.status === "pending_approval" ? (
                <ReasonDialog
                  trigger={<span className="font-semibold text-teal-deep">Approve account</span>}
                  title="Approve this client account?"
                  description="The client will be able to sign in and access their profile and case portal."
                  confirmLabel="Approve"
                  onConfirm={action("approve", "Client account approved.")}
                />
              ) : null}
              <ReasonDialog
                trigger="Send password reset link"
                title="Send a password reset link?"
                description="The link is emailed to the client. You will not see it, and you cannot set or view their password."
                confirmLabel="Send link"
                onConfirm={action("reset_link", "Password reset link sent to the client.")}
              />
              {user.status === "suspended" ? (
                <ReasonDialog
                  trigger="Reactivate account"
                  title="Reactivate this account?"
                  description="The client will be able to sign in again."
                  confirmLabel="Reactivate"
                  onConfirm={action("reactivate", "Account reactivated.")}
                />
              ) : (
                <ReasonDialog
                  trigger={<span className="text-destructive">Suspend account</span>}
                  title="Suspend this account?"
                  description="The client will be signed out and unable to sign in until you reactivate the account. Their records are kept."
                  confirmLabel="Suspend"
                  onConfirm={action("suspend", "Account suspended.")}
                />
              )}
            </div>
          </Card>

          <Card title="Deletion request">
            {user.deletion_request_id ? (
              <div>
                <p className="rounded-lg bg-notice p-3 text-[0.95rem] font-medium text-notice-foreground">
                  This client has asked for their account and records to be deleted.
                </p>
                <div className="mt-4 flex flex-col items-start gap-3">
                  <ReasonDialog
                    trigger={<span className="text-destructive">Approve and delete account</span>}
                    title="Delete this account permanently?"
                    description="The client's profile, case, messages, invoices and uploaded files are deleted. This cannot be undone. Check first whether any record must be kept by law."
                    confirmLabel="Delete account"
                    confirmWord="DELETE"
                    onConfirm={async (reason) => {
                      const done = await action("approve_deletion", "Account deleted.")(reason);
                      if (done) await navigate({ to: "/admin/users" });
                      return done;
                    }}
                  />
                  <ReasonDialog
                    trigger="Decline request"
                    title="Decline this deletion request?"
                    description="Give the reason, for example a legal duty to keep the records. Tell the client separately."
                    confirmLabel="Decline request"
                    onConfirm={action("decline_deletion", "Deletion request declined.")}
                  />
                </div>
              </div>
            ) : (
              <p className="text-[0.95rem] text-muted-foreground">
                No open request. Accounts are only deleted after the client asks for it in their Settings.
              </p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
