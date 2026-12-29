# Roadmap

- [x] Home page scan code at the foot of the page, encoding the site address; verified by decoding the rendered code on desktop and mobile

- [x] Searchable country selection across account creation and profile editing; live account-form feedback and desktop/mobile checks (confirmation email delivery not retested)

- [x] Fundora Recovery site: 10 pages, contact form stored and emailed to the project owner
- [x] Homepage scam chooser, rotating topics and pre-selected consultation options
- [x] Start your claim form, client sign-in and secure client area (Overview, My Case, Documents, Messages, Payments, Settings)
- [x] Admin dashboard, separate from the homepage: Overview, Users, Cases, Documents, Messages, Payments, Audit Log, Complaints, Settings
- [x] Admin-to-client cross-check with a test client: officer and fee, status, tasks, document requests, replies, private notes, document download, invoice, paid, refund, edit client, suspend, reactivate, deletion decline and approve all reach the client correctly
- [ ] Not checked yet: invite email, password reset link email and the admin sign-in alert email (no test emails were sent)
- [x] Single administrator account configured; admin access requires a confirmed email instead of two-factor
- [x] Client access requires a confirmed email instead of two-factor; client navigation and overview simplified
- [ ] Notification preferences are saved, but no case-update or new-message emails are sent to clients yet
- [ ] Waiting on user: registration number and issuing body, real contact phone number to replace +1 XXXX, team and qualifications, refund terms and payment timing, founding story
- [ ] Waiting on user: Privacy, Terms and Complaints are draft outlines needing legal review
- [ ] When all placeholders are filled: set SITE_IS_DRAFT to false in src/content/site.ts, then publish
