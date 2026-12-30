# REST API and Postman walkthrough

Use `http://localhost:5000/api` as the base URL. Keep the Postman cookie jar enabled for localhost. Send `Content-Type: application/json` on all POST, PUT and DELETE calls. Send `{}` when there are no fields. A browser must use the configured origin. Successful JSON has a `data` field and failures have an `error` string.

## Identity

| Method and path | Request and behavior |
| --- | --- |
| POST /auth/register | name, email, username, password. Returns a setup challenge with 201. |
| POST /auth/login | username, password, plus admin=true only on admin login. Returns challenge, setup, image, mirror and expiresAt. |
| POST /auth/graphical-verify | challenge, image and cells. Returns identity and sets cookie on success. |
| GET /auth/me | Current ID, display name, username, email and role. |
| GET /auth/profile | Authenticated owner’s identity and saved shipping fields. |
| PUT /auth/profile | name, phone, address. Contact and address are encrypted. |
| POST /auth/logout | Empty object. Revokes session and clears cookie. |
| GET /activity | Latest 50 events for the current account. |

Use 3–30 letters, digits, underscores, hyphens or dots for the username and 12–128 characters for a new password. The image is an integer from 0 to 2. Cells are zero-based row-major indices in the **displayed** 5×5 image. Send three to five distinct integers. The command-line admin prompt alone uses 1–25. For a mirrored challenge, display the registered scene reflected horizontally and select the original landmarks. Each validly formed submission consumes the challenge. A new challenge requires a fresh password check.

## Shopping

| Method and path | Behavior |
| --- | --- |
| GET /categories | Active categories. |
| GET /products | Active products in active categories. Search, sorting and filtering run locally. |
| GET /products/:id | Active product by MongoDB ID. |
| GET /cart | Current items, stock, unit prices and total. |
| POST /cart/items | productId and positive integer quantity to add. |
| PUT /cart/items/:id | Replace quantity using the product ID. |
| DELETE /cart/items/:id | Remove product by product ID. Send an empty object. |
| POST /orders | shipping object and expected integer total in INR. Returns id and orderId with 201. |
| GET /orders | Signed-in owner’s history and last verification results. |
| GET /orders/:id | Order contents and shipping for the owner. |
| GET /orders/:id/integrity | Live verification for the owner. Also records an audit event. |

Use the internal MongoDB ID from the response in URL parameters. The public order number begins with AG-. A checkout body for one Aero Max at the seeded price follows.

```json
{
  "shipping": {
    "name": "Demo",
    "phone": "9876543210",
    "address": "Example delivery address"
  },
  "total": 29990
}
```

No payment credentials are accepted by this schema. If the price or quantity changed, fetch the cart again. Verification returns result, computed, chainHash, reference, transaction, block and orderId when available.

## Administration

All paths in this table require the server-side administrator role.

| Method and path | Behavior |
| --- | --- |
| GET /admin/dashboard | Account and order counts, contract event count, last verified totals, failed checks, alerts, pending writes and UTC chart buckets. |
| GET, POST /admin/products | List all products or create one. |
| PUT, DELETE /admin/products/:id | Submit a complete replacement form or archive. |
| GET, POST /admin/categories | List or create a category with name, description and status. |
| PUT, DELETE /admin/categories/:id | Update or archive a category. |
| GET /admin/users | Identity, role, state and lock time. No verifier fields. |
| PUT /admin/users/:id | Set customer accountStatus to active or inactive and revoke sessions. |
| GET /admin/orders | All order summaries. |
| GET /admin/orders/:id | Fulfilment details for an individual order. |
| PUT /admin/orders/:id | orderStatus must be the next stage. Requires successful live verification. |
| GET /admin/security-logs | Latest 500 security events. |
| GET /admin/blockchain-logs | Emitted events and local receipt comparisons, earlier versions and pending rows. |
| POST /admin/verify-integrity/:id | Fresh verification of the chosen order. Send an empty object. |

Product writes accept name, description, price (1–10,000,000 whole rupees), category (existing MongoDB ID), image (HTTPS URL or studio:0 through studio:8), stock (0–1,000,000), status (active or inactive) and an optional badge. Use trusted external images because a browser request discloses its network address to the image host.

## Failures and limits

400 indicates validation or an invalid transition, 401 invalid credentials or an expired session, 403 insufficient permission or rejected origin, 404 missing or inaccessible record, 409 duplicate, integrity or inventory conflict, 413 oversized body, 415 wrong content type, 429 rate limit and 500 a server-side failure. Body limit is 16 KiB. Limits per IP per minute are 180 overall, 8 registrations, 15 password requests and 12 graphical submissions. The graphical and password checks also share a per-account failure counter.


## Importable collection

Import [Aegis.postman_collection.json](Aegis.postman_collection.json) into Postman. Run requests individually on disposable data. The collection includes writes and archive operations. Set the local variables username, email, password, adminUsername and adminPassword as needed using private local values. Copy challenge from the password response. Set image to a number and cells to a JSON array of the displayed indices. Set total to the cart total and productId, orderId, categoryId or userId to the corresponding MongoDB ID as required. Do not sync, export or share real credentials or patterns.
