# Verification and test plan

## Automated checks

Run `npm ci`, `npm run setup`, start local MongoDB on port 27017, then run `npm test` and `npm run build` in the root. The suite uses a unique temporary database named aegis_test_ followed by random bytes. It drops only that test database. Contract tests compile Solidity and execute transactions on disposable in-process Ganache networks. Tests never use mock verification results for a successful check.

| Group | Assertions |
| --- | --- |
| Encryption | Round trip, IV randomness, wrong key, wrong associated data, changed tag and ciphertext rejection. |
| Registration | Duplicate email, no access before enrollment, one-use setup, Argon2id verifiers and secret response filtering. |
| Login | Wrong password, wrong pattern, replay rejection, valid challenge, revoked session, origin and role enforcement. |
| Checkout | Protected profile, add/update/remove cart, server pricing, encrypted snapshot, history and live matching hash. |
| Integrity | Owner isolation, administrator order transition, version history, modified record, alert and transaction receipt. |
| Restrictions | Repeated failed graphical submissions, account lock, IP limit, offline verification result. |
| Catalogue | Admin category and product writes, archiving, visibility and session revocation. |
| Solidity | Unprivileged writer rejection, record lookup, expected and changed digest, stale writer protection, history. |

## Browser walkthrough

The screenshot run uses Playwright Core with a locally installed Chromium browser. The script creates an administrator, registers a customer and exercises real HTTP routes. Run it only in a separate extracted copy with its own generated keys, local chain and empty demo database. It changes test inventory, creates test orders and overwrites the screenshot set. Stop other instances on these ports first.

1. In that copy run `npm ci` and `npm run setup`. Start MongoDB and run `npm run chain` in one terminal.
2. In a second PowerShell window run the commands below. Use a unique database suffix each time.

```powershell
$env:MONGO_URI="mongodb://127.0.0.1:27017/aegis_browser_demo1"
npm run deploy
npm run seed
npm run dev
```

3. In another window use the same URI. Google Chrome is the default. To use another Chromium installation set CHROME_PATH to its executable.

```powershell
$env:MONGO_URI="mongodb://127.0.0.1:27017/aegis_browser_demo1"
npm run smoke
```

4. Inspect [screenshots](screenshots.md). The walkthrough checks the home page at 1440, 1024 and 390 CSS pixels, the mobile admin view and browser errors. It signs in, saves a profile, changes cart quantity, checks out, compares order hashes, opens order details, advances the order as admin and confirms a controlled alteration is visible. The test restores the altered field and verifies again. It does not take screenshots of credentials, selected cells, private addresses or real customer data.

## Manual integrity exercise

Use only a disposable database with synthetic data.

1. Place an order in the UI. Confirm both digests match with **Verify Data Integrity**. Record the order number and transaction.
2. In Compass find that order by orderId. Write down its original orderStatus. Change only that field directly to a different stage and save. Leave the encrypted data, hash, signature and receipt unchanged.
3. In admin **Data integrity**, select that order and run verification. Expect **Tampered**. Confirm an INTEGRITY_TAMPERED event, an increased alert count and blocked status advancement.
4. Restore the original status exactly and verify again. Expect **Verified**. The previous alert remains in event history.
5. To check outages, stop the local chain after API startup and retry verification. A disconnected ledger must never produce a new Verified result. Restart the same chain, wait for pending writes to settle and verify again.

## Run record

The supplied project was exercised with Node 24, MongoDB 7.0.14, Ganache 7.9.2, Solidity compiler 0.8.30 and Chromium 141 on Linux. All eight automated groups passed. The real browser walkthrough passed including the changed and restored order. npm ci was checked against a clean dependency directory. Windows batch execution and native Windows dependency installation were not exercised here. No independent audit, load test or formal certification was performed.

