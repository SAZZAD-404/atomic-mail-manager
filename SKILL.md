# **Atomic Mail account creation — auto (as actually done)**

Example workflow — replace the sample personal details below with your own.

1. User uploaded `MUSE-SKILL.md` (Atomic Mail A-to-Z skill) and chose
   "I want to create Atomic Mail accounts".
2. Assistant asked for batch setup: count/range, exact username pattern,
   name, aliases, spreadsheet record, browser, seed-phrase choice.
3. User replied: "1 mail create koro all ditels random"
   (create 1 mail, all details random).
4. Assistant generated random details and confirmed the whole plan in one
   message before starting:
    - Name: Alex Carter
    - Email: alexcd1234@atomicmail.io
     (username = name + random letters/digits: `alex` + `cd1234`)
    - Browser: cloud browser
    - Seed phrase: skip (warned first: shown once, may not be viewable again)
    - Recovery email / paid plan: skip / none
    - Password: secure form only, never chat
    - Captcha: browser auto-solve (if requested; otherwise user solves)
    - If username taken: pick another random username and report it
     (random-details delegation overrides the no-substitute rule)
    - Aliases were NOT in the first confirmed plan; the user added them
     afterwards (step 11).
5. User confirmed: "Hya, ei details diye start koro".
6. Signup ran in the cloud browser at
   `https://atomicmail.io/app/auth/sign-up`:
    - First name / last name entered, then username entered and accepted;
     flow advanced to "Create a strong password" (Password + Confirm).
    - A Secure Vault secure-entry card appeared in chat; the user entered
     the password there. It was saved in Secure Vault and filled into
     both fields. The password was never asked for, shown, or recorded
     in chat, files, or memory.
7. The user chose browser auto-solving for captcha. The assistant did not
   interrupt the password card, and applied the change when the captcha
   actually appeared: the browser was told to keep solving it itself and
   only hand over to the user if it genuinely could not get through.
8. Seed-phrase step ("Save your Seed Phrase"): clicked
   **Download & Proceed** without copying, reading aloud, screenshotting,
   or reporting the phrase.
9. hCaptcha appeared ("Drag the matching puzzle piece into the gap to
   fix the image"). It was auto-solved in the browser: an initial drag
   attempt was rejected, the challenge was refreshed, then the matching
   piece was dragged into the gap and Verify clicked — passed.
10. "Add recovery email" step (marked OPTIONAL): skipped. No paid plan,
    no payment details, no phone number. Clicked **Sign in now**; the
    inbox loaded (`/app/mailbox/...`) with 4 welcome messages (22:15).
    Self-test: composed a message to the account's own address, subject
    `Atomic Mail test`, sent it (confirmed in Sent 22:16), and it arrived
    in the Inbox at 22:20. Account creation verified end to end.
11. User then sent screenshots of the alias UI and said
    "eigula o korbe auto" (do these automatically too). Screenshots showed:
    - "ALIASES" section with a `+`
    - "Alias — Custom address, more controlled and reusable" row
    - Create form: **Username** "Type your alias..." `@atomicmail.io`,
      **Name (publicly visible)** "Type alias name...",
      "Your free aliases — 0/10 used", black **Create** button
    Assistant reported the finished main account, then started all 10
    aliases automatically in the same signed-in session:
    `alexcd1234a` … `alexcd1234j` @atomicmail.io, name
    "Alex Carter" each. (At the time this file was written, alias
    creation was running and not yet confirmed 10/10 — always verify
    the final count before reporting aliases as done.)
12. Durable facts saved to memory: account email, name, date, password in
    Secure Vault, seed skipped, inbox + self-test verified, aliases
    requested. No password or seed phrase in memory.

Not done in this run (from the original skill, only if the user asks):
Google Sheet recording, building the multi-account Manager (Electron)
app (its full section is included below), more than 1 account.

## Hard rules (never break)

1. **Secrets never in chat.** Passwords, seed phrases, tokens: never ask
   for them in chat, never accept/store/repeat them from a paste or
   screenshot, never write them into a sheet, file, memory, or log.
   Passwords go through a Secure Vault secure-entry card, or the user
   types them themselves. If the user pastes a secret, refuse to use/save
   it, warn once, and give the secure step.
2. **Confirm the plan before the first signup** — even when details are
   random. One short message: count, name, exact email/username, browser,
   seed-phrase choice, recovery/paid = skip, password via secure form,
   captcha handling, what happens if the username is taken. Start only
   after the user confirms (a tap option like "Hya, ei details diye start
   koro" works well).
3. **Seed phrase:** warn first that it is shown once and may be impossible
   to view again later; then follow the user's choice
   (skip / pause-and-copy-themselves / recovery email). Skip = click
   **Download & Proceed** without copying, reading, screenshotting, or
   reporting the phrase. A skip after the warning is a decision.
4. **Captcha:** ask the user whether they want to solve captchas
   manually or have the browser attempt them. If the user explicitly
   instructs auto-solving, the browser keeps trying the challenge itself
   with sustained effort (refresh and retry a rejected attempt); hand the
   live browser to the user only as a last resort if it genuinely cannot
   get through. Never use an external captcha-solving service, and never
   route around a site block/rate-limit.
5. **Free only unless the user says otherwise:** no paid plan, no payment
   details, no phone number, skip optional recovery email.
6. **Username:** if the user gave an exact username/pattern, never
   substitute — stop and report if taken. If the user delegated random
   details, another similar random username is fine; report the exact
   final email.
7. **Stop conditions:** site limit/block/rate-limit, login rejected (try a
   saved password once — never retry repeatedly, lockout risk), or the
   user says stop. Report plainly what happened, how far it got, and what
   is needed. Split large batches across sessions if rate-limited; say
   where it paused so it resumes at the next number.
8. **Verify, don't assume:** account is done only when the inbox loads;
   aliases are done only when the count reads 10/10 and each address is
   listed. Name anything unverified instead of rounding up.

## Setup: gathering details

- If the user gives full details, spell the username pattern back exactly
  (one wrong letter creates the wrong account) and confirm the batch:
  count/range, name on accounts, aliases per account, record location,
  browser.
- If the user says random ("all details random"), generate:
    - a plausible first/last name,
    - username = first name + 4 random letters + 4 random digits
    (e.g. `alex` + `cd1234`), lowercase,
    - then confirm the plan (rule 2) before starting.
- Aliases: ask or confirm; some users add them after the main account is
  done. Default pattern: `<username>a` … `<username>j`, name = account
  name, 10 per account (free limit).
- Record: spreadsheet link if the user has one; otherwise report in chat
  and save the non-secret facts to memory. Sheet layout that works:
  A Name, B Email, C Password (= `Saved in Secure Vault` only),
  D `https://atomicmail.io/`, E–N Aliases 1–10, one account per row.
  Read the sheet layout before writing, write each finished account
  immediately, read it back. Never read back or use a password a user
  typed into a sheet.
- Browser: cloud browser when the user confirms it; the user's own
  Chrome (Muse extension) if they prefer. Captcha/password steps may
  need the user regardless.

### Batch setup facts (from the original skill)

Fill these in from the user's answers before starting a batch; never
assume them:

- Username pattern and range, e.g. `<pattern>01` to `<pattern>15`
  @atomicmail.io. Spell the pattern back exactly — one wrong letter
  creates the wrong account.
- Name on the accounts: `<FirstName> <LastName>`.
- Aliases per account: the free limit is **10 per account**. Alias
  pattern: `<pattern><NN>a` to `<pattern><NN>j` for account number NN.
  (Single random account: `<username>a` to `<username>j`.)
- Record: the user's spreadsheet (ask for the link). Layout that works:
  columns A Name, B Email, C Password, D Temp mail site, E–N "Aliases 1"
  to "Aliases 10", one account per row. Write only non-secret data: Name,
  Email, Password column = `Saved in Secure Vault`, site =
  `https://atomicmail.io/`, aliases in E–N. If a row already contains a
  password the user filled in, never read it back, quote it, or use it.
  The user's layout wins if they rearrange columns mid-batch.
- Which accounts already exist and which aliases they already have —
  check before creating, never duplicate, never delete an existing alias
  to make room without explicit permission.
- Password + recovery settled before starting: one secure password entry
  reused for the whole batch is fine if the user wants that; name the
  exact username the saved login must carry. Seed-phrase choice per
  hard rule 3.

## A to Z: creating one account

1. Log out of any signed-in Atomic Mail account; confirm the sign-in page
   (`https://atomicmail.io/app/auth/sign-in`) if needed.
2. Open signup: `https://atomicmail.io/app/auth/sign-up`.
3. Fill **First name**, **Last name**, then **username** exactly as
   confirmed. Continue. If username taken: apply rule 6.
4. **Password step** ("Create a strong password", Password + Confirm):
   secure-entry card in chat; user enters the password there; it is saved
   in Secure Vault and filled in. Tell the user in chat: username
   accepted, enter the password in the secure card, don't write it in
   chat, the task continues by itself and the card waits about 2 hours.
   When the form is submitted, confirm briefly that the login is saved.
5. **Seed phrase step:** follow rule 3 (skip = Download & Proceed,
   phrase never copied/reported).
6. **Captcha (hCaptcha)** may appear after the seed step and at alias
   creation: apply rule 4 (if the user requested auto-solving, try that
   first).
   A drag-the-piece puzzle may reject the first attempt — refresh and
   retry before giving up.
7. **Recovery email step** (OPTIONAL): click **Skip** unless the user
   chose otherwise. No paid plan/payment/phone.
8. **Welcome page:** click **Sign in now**. Confirm the inbox loads
   (URL contains `/app/mailbox`, welcome messages visible). That is the
   account-created proof.
9. **Self-test:** compose to the account's own address, subject
   `Atomic Mail test`, send, confirm it arrives in the Inbox; note the
   arrival time. (Arrival can lag a few minutes — check Sent too.)
10. **Aliases (10), when the user wants them — do them automatically:**
    - Go to the aliases UI (Settings → Addresses & Aliases, or the
      ALIASES `+` / "Alias — Custom address, more controlled and
      reusable" row, per the user's screenshots).
    - Check the current count/list first (e.g. `0/10 used`). Keep any
      existing aliases; only create the missing ones up to 10 total;
      never delete an existing alias to make room without explicit
      permission.
    - For each letter a–j: **Username** = `<username><letter>`,
      **Name (publicly visible)** = account name, click **Create**.
    - Captcha per alias: rule 4.
    - If an alias name is taken, add `1` at the end
      (e.g. `<username>b1`) and report the exact final address.
    - Confirm each creation (toast "New alias has been created" / count
      going up 1/10 … 10/10 / alias listed).
11. **Record** (if a sheet/record was agreed): append the row with
    non-secret data only, read it back, verify email + 10 aliases +
    exact spellings.
12. **Report** briefly in the user's register: exact email, name, captcha
    auto-solved, inbox loaded, self-test arrived (+ time), password saved
    securely, seed skipped, alias list + 10/10 when verified, anything
    unverified or blocking. Then log out if more accounts follow, or
    leave signed in if the user is using the account.
13. **Batch:** prove one account end to end first, report, then continue
    the rest without re-asking per account. Brief update per finished
    account; a long silent batch reads as a stall. Final verification:
    re-read the record/counts and report totals + exceptions by name.

Timing expectation to set with the user: one account took about
10 minutes in the cloud browser in the worked example (including
password entry, captcha, and self-test lag); 10 aliases add more time,
mostly captcha rounds. The original skill estimated 15–30 minutes per
account + aliases.
