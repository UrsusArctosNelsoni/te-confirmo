# Te Confirmo

Spanish-language wedding RSVP workspace for Mexican couples and planners. Vite, React, Supabase, Meta Cloud API and Stripe Checkout. The public demo runs without credentials, with fictional contacts and browser-local data.

## Preview

Run `npm ci`, `npm test`, and `npm run dev`. The production command is `npm run build`. In Vercel import this GitHub repo, select Vite and the root directory, and deploy with the defaults. Leave secrets empty for the demo. Branches and pull requests can then receive preview URLs. Use fictional guest lists on shared devices.

## Workspace and message flow

Choose an individual or planner profile on first entry. Individuals manage one wedding. Planners can switch weddings or create more. The demo stores separate local examples for each role, accessible under Mi perfil. In Mensajes, replying as a demo guest updates that wedding’s guest list. Cloud previews are simulations. Open a wedding, import the first Excel worksheet, CSV, TSV or an accessible Google Sheet, map the columns and review rejected rows. For private Sheets, enable the Google Sheets API, create an OAuth web client, allow your Vercel origin, and set VITE_GOOGLE_CLIENT_ID. Otherwise export your private Sheet to Excel/CSV. Compound names are preserved and a separate surname column is supported. Open Plantillas to browse eleven Spanish invitation presets and a personalized option, select text, image or PDF, and try the RSVP buttons for a guest. Saving a design selects it for the wedding. The dashboard supports manual corrections, confirmed seats, dietary notes, transportation and CSV export.

## Connect a pilot

1. Create a Supabase project. Execute `db/schema.sql`, `db/workspace-profiles.sql`, then `db/billing.sql` and `db/storage.sql` once. Enable email magic links, configure delivery and allowed redirect origins. Put the project URL and public anon key in Vercel as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Put the service-role key in the server-only SUPABASE_SERVICE_ROLE_KEY variable. Redeploy after changing frontend variables.
2. Obtain a WhatsApp Business Platform sender, register its phone number and configure a business access token. Configure the variables in .env.example. Pick a supported Graph API version (including the v prefix). Register /api/whatsapp as the HTTPS webhook and subscribe to messages. Use the same verify token on both sides. The handler verifies the raw-body Meta signature and accepts only the configured sender ID.
3. Register the invitation variants you plan to send in WhatsApp Manager. For each design in src/model.js, use the Spanish body with positional parameters in first-appearance order, then a final details parameter and the fixed question “¿Confirmas tu asistencia?”. Register quick replies named “Sí” and “No” in that order. Use separate approved template names for no header, an IMAGE header and a DOCUMENT header. META_TEMPLATE_NAMES is a JSON array indexed by design, starting at zero. Example first entry: `[{"none":"clasica_texto","image":"clasica_foto","document":"clasica_pdf"}]`. A string entry designates an approved text-only variant with both buttons. PDFs and JPEG/PNG images are sent as native headers. The reminder template takes recipient, couple, reserved places and RSVP deadline. The directions template takes recipient, couple and location/link. For an existing database apply `db/upgrade-template-rsvp.sql` once before enabling button templates. A new database gets this function through schema.sql. A single-seat Sí confirms immediately. For multiple seats the worker asks for a count. No records a decline.
4. Set STRIPE_SECRET_KEY, an HTTPS APP_ORIGIN and PACKAGE_INVITE_CENTAVOS (e.g. 1000 for MXN 10 per invite). Checkout bills the entire selected tier once. The client opens Stripe’s hosted checkout. On the next purchase check or campaign launch, the server verifies the Stripe session, currency and amount. The package applies to that wedding. Test payments before enabling a live Stripe key. Changing to a larger paid package requires an operator adjustment for this pilot.
5. For an authorized pilot, set LIVE_WHATSAPP=true after service connections are verified. Only the wedding owner can schedule. Scheduling requires a paid package and a permission declaration. Configure a scheduler to call GET /api/dispatch with Authorization: Bearer <CRON_SECRET> every minute while campaigns are active. Each call handles up to 30 due jobs. Use a scheduler supporting your plan’s frequency. Use separate Supabase projects, test keys and sender for preview vs production.
6. Each wedding/guest/message-type combination is queued once. Initial messages go to pending invitations. Reminders are spaced before the deadline. Directions start ten days before the wedding and wait for confirmation. Dates currently use central Mexico (UTC−06:00). Scheduling again adds missing jobs; existing due dates are retained. Monitor jobs for failed, processing or uncertain outcomes and check Meta delivery before retrying. Stop requests suppress a number globally. Inspect receipts flagged for ambiguous routing. Replies with a seat count or a clear decline update the guest; positive confirmations trigger a single acknowledgement requesting dietary and transport details. Replies prefixed with Dieta: or Transporte: update the corresponding fields. Other replies go to planner review. Refresh the guest dashboard to retrieve incoming replies.

The sample wedding, provider credentials, number purchase and real customer charges are separate. Set up customer-facing policies, final template copy, pricing and payment terms before taking orders.


## Upgrading profiles and messages

For an existing Supabase project run `db/workspace-profiles.sql` to enforce the individual wedding limit across sessions. Roles persist in Supabase Auth user metadata. Existing weddings retain their owner and template defaults.

Plantillas contains invitation, follow-up, event reminder and thank-you categories. Register the follow-up and event reminder bodies from `src/journey.js` with Meta using positional parameters in order of appearance. Set `META_FOLLOWUP_TEMPLATES` and `META_EVENT_REMINDER_TEMPLATES` to JSON arrays of their approved template names in catalog order. The original single-name settings still resolve variant zero for existing installations. The selected thank-you is a service reply after the guest confirms a seat count. It uses the existing inbound webhook and worker.


Each category includes eleven fixed messages and a personalized twelfth slot. A wedding stores its own copy for each slot. For personalized invitations, follow-ups and event reminders, register the exact text with Meta and configure its approved name in the server-only META_CUSTOM_TEMPLATES JSON array. Each entry contains stage (invite, followup or reminder), text with the same named fields as the editor, media (none, image or document) and name. Use the same positional parameter order and invitation details/question/buttons as the presets. Changing the copy or header requires a matching approved version. Personalized thank-you messages use the existing service reply. Gallery artwork is illustrative. Only the invitation media selected in the editor is sent.

## Planner event portfolio

Planner accounts open on Mis eventos. Each event stores its type and title. Existing records default to Boda. The dashboard flags unanswered invitations during the seven days before an event or its RSVP deadline, overdue RSVP deadlines, and replies marked for review. Its pending headcount sums the reserved places on unanswered invitations. Dates use Mexico City calendar days.

For live non-wedding invitations, configure META_GENERAL_INVITE_TEMPLATES, META_GENERAL_FOLLOWUP_TEMPLATES and META_GENERAL_REMINDER_TEMPLATES with approved event-neutral variants, using the same array formats as the wedding equivalents. The demo works without these variables.

## Flujo de mensajes

Each event has a visual flow with stage-specific templates, individual follow-up overrides, confirmation and decline branches, and an outbound budget of 2–5 messages per contact (default 5). The invitation, seat-count prompt, follow-ups, confirmation acknowledgement and directions each use a slot. No reply stops at the configured last follow-up. Declines suppress further sends. Simulations do not enqueue messages. The directions offset defaults to seven days and applies when scheduling jobs. Adding rounds to an already scheduled campaign requires scheduling the campaign again to add missing jobs. Previously queued dates are retained. Changing a slot's template affects pending sends.

Existing Supabase databases must apply `db/flow-budget.sql` before deploying the updated dispatch worker. Fresh databases get the reservation function in schema.sql. The worker reserves budget atomically before every provider request. An uncertain outcome retains its reservation. A provider rejection releases it. Scheduled execution requires the existing authenticated dispatcher and approved WhatsApp templates.

### Location data

The build generates country-specific location catalogs from [country-state-city](https://github.com/harpreetkhalsagtbit/country-state-city), based on the [Countries States Cities Database](https://github.com/dr5hn/countries-states-cities-database). A local typeahead API uses Photon/OpenStreetMap with the selected country and city coordinates. To exercise address lookup in development, use the Vercel development server so `/api/address-suggestions` is available.
