# Architecture and security boundaries

![Architecture](architecture.svg)

The React app uses Vite’s same-origin API proxy. Axios sends the HttpOnly session cookie. Express applies Helmet, exact origin checks, JSON content checks, IP limits and Zod validation. All admin routes reload the role and account status from MongoDB. A customer order query includes both the authenticated owner and the MongoDB document ID.

## Sign-in

1. Registration fixes the role to customer. The password goes through Argon2id with 64 MiB memory, three passes and parallelism one. A pending account expires in 24 hours. Login compares the password before issuing a graphical challenge.
2. A random 256-bit token is returned to the UI. MongoDB stores its SHA-256 digest, owner, five-minute expiry, setup flag and random horizontal reflection flag. The UI uses a canvas and 25 focusable controls. The server consumes the token atomically and compensates for reflection.
3. The graphical secret is an HMAC-SHA-256 over a domain label, account ID, image index and ordered original cells, followed by a separately salted Argon2id hash. Cell coordinates are absent from stored verifiers and responses. Three to five distinct cells are required. Five consecutive failed checks cause a 15-minute account restriction. Password and pattern are both knowledge checks. A stolen password and observed pattern would require a separate possession factor to defend against, such as WebAuthn.
4. Successful verification issues a two-hour HS256 JWT with a random session ID in an HttpOnly, SameSite Strict cookie scoped to /api. Only a digest of the session ID is stored. Logout and administrator deactivation revoke server sessions. Local HTTP uses COOKIE_SECURE=false. Require HTTPS and Secure cookies for any hosted environment.

## Protected orders

AES-256-GCM uses a new 12-byte IV per encryption and a 16-byte authentication tag. The stored envelope is base64(IV).base64(ciphertext).base64(tag). Associated data binds a profile to its user ID and an order to its public order number and owner. Decryption runs only on authorized server paths. The payment field is a simulation label.

Canonical encoding uses UTF-8 JSON arrays with a version label, fixed element order, string IDs and UTC ISO timestamps. An order digest covers ["order/v1", Mongo ID, order number, owner ID, creation time, order status, encrypted envelope]. Event digests cover ["event/v1", log ID, event timestamp, optional actor ID, event type, result, optional order number]. Reference keys hash the record type and Mongo ID. Only opaque references, digests, numeric event types and timestamps appear in contract records. The EVM also records the transaction sender and block metadata.

| Solidity code | Meaning |
| --- | --- |
| 1 | Order version |
| 2 | Password failure or completed login |
| 3 | Graphical failure |
| 4 | Integrity result |
| 5 | Other account or catalogue activity |

The server signs pending writes with a domain-separated HMAC, stores them in MongoDB, and serializes Ethereum writes to avoid nonce races within one process. The contract requires its immutable writer, an expected previous hash and a changed, nonzero digest. Only order references can advance. Ethereum event history retains each prior version. A retry looks for a matching event before resubmitting. Receipt fields remain outside the order digest and are checked against the actual emitted event.

Verification fetches the latest contract record, recalculates the digest and checks the transaction hash and block. The app records the result and submits an event. A cached status is the last completed check. Manual verification is needed after an external database change. A missing connection produces Unavailable. Pending means confirmation is incomplete. A mismatch produces Tampered. The admin audit list reads contract history and labels older order versions Historical. An Unlinked row has no corresponding local document.

## Trust model and limits

- This detects changes to protected order snapshots relative to an intact ledger and keys. It cannot defend against a host administrator controlling the database, application secrets and local chain together. Ganache provides local EVM execution without independent validators.
- Profile contact and address data and the complete order payload are encrypted. Login name, display name, email, role, product data, cart contents and routing metadata remain queryable. A profile has GCM protection but no independent blockchain version history. Admin changes and authentication results create event records. Request logs omit bodies, credentials, query strings and concrete resource IDs.
- Inventory uses conditional stock decrements, cart version checks and compensating writes. A hard process interruption between collections can require reconciliation. Use MongoDB replica-set transactions and an idempotent durable job queue before accepting real orders. IP counters are process-local. The audit and catalogue queries target classroom-sized data.
- A production deployment also needs a supported ledger, managed key rotation, TLS, authenticated least-privilege database access, distributed limits, identity recovery, accessible alternative authentication, monitoring, dependency review and an independent security assessment. The included development stack has no real payment integration.
- The dashboard security score is a UI summary. Both completed sign-in checks contribute 70 points and the last verified share of orders contributes up to 30. It is not a risk prediction.

## Implementation references

[OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OWASP cryptographic storage](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html) · [OWASP authentication factors](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
