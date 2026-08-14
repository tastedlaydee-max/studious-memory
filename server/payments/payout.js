// server/payments/payout.js
// Secure, secret-driven payout script (provider-agnostic stub / optional HTTP call).
// Usage (locally): PAYMENT_MODE=dry-run node server/payments/payout.js --amount 1000 --payee "Jane Doe"

require('dotenv').config();
const { argv } = require('process');

function parseArgs() {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const value = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[key] = value;
    }
  }
  return args;
}

const args = parseArgs();

const PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER || 'GENERIC';
const PAYMENT_ACCOUNT_NUMBER = process.env.PAYMENT_ACCOUNT_NUMBER;
const PAYMENT_SORT_CODE = process.env.PAYMENT_SORT_CODE;
const PAYMENT_PROVIDER_API_KEY = process.env.PAYMENT_PROVIDER_API_KEY;
const PAYMENT_PROVIDER_API_URL = process.env.PAYMENT_PROVIDER_API_URL; // optional
const PAYMENT_MODE = (process.env.PAYMENT_MODE || 'dry-run').toLowerCase();

async function runPayout(amountPence, payeeName, metadata = {}) {
  console.log('--- Payout requested ---');
  console.log(`provider: ${PAYMENT_PROVIDER}`);
  console.log(`mode: ${PAYMENT_MODE}`);
  console.log(`amount (pence): ${amountPence}`);
  console.log(`payee: ${payeeName}`);
  console.log('metadata:', metadata);

  // Dry-run mode should work without secrets so we can demo safely
  if (PAYMENT_MODE === 'dry-run') {
    console.log('\n[DRY-RUN] No money will be sent. This is a safe demonstration.');
    console.log('[DRY-RUN] Payout details (redacted):');
    console.table({
      to_account: PAYMENT_ACCOUNT_NUMBER ? 'REDACTED' : 'NOT SET',
      to_sort_code: PAYMENT_SORT_CODE ? 'REDACTED' : 'NOT SET',
      amount_pence: amountPence,
      payee: payeeName,
    });
    return { success: true, dryRun: true };
  }

  // For live mode, require essential secrets
  if (!PAYMENT_ACCOUNT_NUMBER || !PAYMENT_SORT_CODE) {
    console.warn('Missing PAYMENT_ACCOUNT_NUMBER or PAYMENT_SORT_CODE in env. Aborting live payout.');
    return { success: false, reason: 'missing-secrets' };
  }

  // If provider API URL and key provided, attempt a basic HTTP POST (provider-specific integration
  // should replace this with official SDK / API payloads).
  if (PAYMENT_PROVIDER_API_URL && PAYMENT_PROVIDER_API_KEY) {
    try {
      const fetch = global.fetch || (await import('node-fetch')).default; // node 18+ has fetch
      const res = await fetch(PAYMENT_PROVIDER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${PAYMENT_PROVIDER_API_KEY}`,
        },
        body: JSON.stringify({
          provider: PAYMENT_PROVIDER,
          amount_pence: amountPence,
          payee_name: payeeName,
          account_number: PAYMENT_ACCOUNT_NUMBER,
          sort_code: PAYMENT_SORT_CODE,
          metadata,
        }),
      });

      let body;
      try { body = await res.json(); } catch(e) { body = await res.text(); }
      console.log('Provider response status:', res.status);
      console.log('Provider response body:', body);
      if (!res.ok) {
        return { success: false, status: res.status, body };
      }
      return { success: true, status: res.status, body };
    } catch (err) {
      console.error('Error calling payment provider API:', err);
      return { success: false, error: err.message };
    }
  }

  // If no API URL provided, instruct ops to wire a provider or use an SDK.
  console.warn('No PAYMENT_PROVIDER_API_URL or PAYMENT_PROVIDER_API_KEY set. Configure a provider or use dry-run mode.');
  return { success: false, reason: 'no-provider-configured' };
}

async function main() {
  const amountArg = args.amount || args.a;
  const payeeArg = args.payee || args.p || 'Unknown payee';
  if (!amountArg) {
    console.error('Missing --amount argument (in pence). Example: --amount 1000');
    process.exit(1);
  }
  const amountPence = parseInt(amountArg, 10);
  if (Number.isNaN(amountPence) || amountPence <= 0) {
    console.error('--amount must be a positive integer (pence).');
    process.exit(1);
  }

  const result = await runPayout(amountPence, payeeArg, { initiated_by: 'ci-workflow' });
  console.log('\nPayout result:', result);
  if (!result.success) process.exit(2);
}

if (require.main === module) {
  main();
}

module.exports = { runPayout };