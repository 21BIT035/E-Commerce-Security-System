# MongoDB design

Open Compass at `mongodb://127.0.0.1:27017/ecommerce_security`. The authoritative schemas are in `backend/src/models/index.js`. Running `npm run seed` initializes indexes for all models and upserts missing categories and products. Each schema includes timestamps and a version key.

| Collection | Fields and indexes |
| --- | --- |
| users | Unique lowercase username and email, name, passwordHash, graphicalVerifier, image index, role, encryptedProfile, accountStatus, failures, lockedUntil and TTL pendingUntil. |
| challenges | Unique token digest, indexed userId, setup flag, mirror flag and TTL expiresAt. An atomic find-and-delete consumes a challenge. |
| sessions | Unique session digest, indexed userId and TTL expiresAt. Expiration is enforced during access as well as by MongoDB cleanup. |
| categories | Unique name, description, status. Archiving a category hides its products. |
| products | Unique name, description, integer INR price, indexed category ID, studio image reference or HTTPS URL, stock, badge and status. |
| carts | Unique userId with embedded productId and quantity pairs. The API allows 1 through 25 per product within available stock. |
| orders | Unique orderId, indexed userId, encryptedOrderData, orderStatus, integrityHash, previousHash, private outbox signature, blockchainTransactionHash, blockchainBlockNumber, verification, checkedAt. |
| securitylogs | Indexed optional userId, indexed eventType and timestamp, eventHash, optional orderId, status, private outbox signature and receipt fields. |

```mermaid
erDiagram
    USER ||--o{ SESSION : owns
    USER ||--o{ CHALLENGE : receives
    USER ||--o| CART : owns
    CART ||--o{ CART_ITEM : embeds
    PRODUCT ||--o{ CART_ITEM : references
    CATEGORY ||--o{ PRODUCT : groups
    USER ||--o{ ORDER : places
    USER o|--o{ SECURITY_LOG : generates
    ORDER o|--o{ SECURITY_LOG : concerns
```

Archived products remain referenceable by old carts. Each order stores product names, IDs, quantities, image references, unit prices, delivery details, total and simulated payment label as an encrypted snapshot. Price changes cannot change an existing snapshot. Passwords, graphical verifiers, encryption envelopes and outbox signatures use explicit opt-in selection. Controllers build safe identity and order responses.
