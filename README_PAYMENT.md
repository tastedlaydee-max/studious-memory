Payments integration (secure, secret-driven)

Important: Do NOT store bank account numbers, sort codes, or API keys in the repo or issues.
Use GitHub repository/organization Secrets (Settings → Secrets → Actions) or an external secret manager.

Required secrets (names used by the workflows):
- PAYMENT_PROVIDER (string) e.g. "POCKIT" or "GENERIC"
- PAYMENT_ACCOUNT_NUMBER
- PAYMENT_SORT_CODE
- PAYMENT_PROVIDER_API_KEY (if your provider needs one)
- PAYMENT_PROVIDER_API_URL (optional; provider POST endpoint)
- PAYMENT_MODE (optional) - "dry-run" or "live". Recommend default "dry-run".

Add a secret via UI or gh cli:
- gh secret set PAYMENT_ACCOUNT_NUMBER --body "<account-number>"   <-- DO NOT run this command in public logs

Local testing:
1) Create a .env file at server/.env (never commit this)
PAYMENT_PROVIDER=GENERIC
PAYMENT_ACCOUNT_NUMBER=REPLACE_ME
PAYMENT_SORT_CODE=REPLACE_ME
PAYMENT_MODE=dry-run
PAYMENT_PROVIDER_API_URL=
PAYMENT_PROVIDER_API_KEY=

2) Run:
cd server
npm ci
node payments/payout.js --amount 1000 --payee "Payee Name"

GitHub Actions:
- Use the workflow "Manual Payout (secure)" in .github/workflows/payment.yml (dispatch manually from Actions tab).
- The workflow runs in dry-run mode unless PAYMENT_MODE secret is set to live.

Security notes:
- Do not commit secrets.
- Prefer using a payment provider (Stripe Connect, GoCardless, provider SDK) instead of direct bank transfers unless you have the proper compliance/agreements.
- Keep PAYMENT_MODE=dry-run by default to avoid accidental live payouts.
