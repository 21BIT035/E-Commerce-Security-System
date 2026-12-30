# Aegis · Secure commerce

**Enhancing E-Commerce Security Through Blockchain-Integrated Encryption and Graphical Pixel Authentication**

A local academic shopping application with a React storefront, Express API, MongoDB and a Solidity contract on Ganache. Includes nine sample electronics products priced in Indian rupees. All payments are simulated. Use fictional customer data.

![Storefront](docs/screenshots/01-home.png)

## Windows 10 / 11 quick start

Install 64-bit [Node.js 24 with npm](https://nodejs.org/), [MongoDB Community Server](https://www.mongodb.com/try/download/community) with the Windows service option, and optionally [Compass](https://www.mongodb.com/try/download/compass). Extract the ZIP to a short writable path such as `C:\Projects\Aegis`. Open the folder containing this README in VS Code. Docker, MetaMask and a global Solidity compiler are unnecessary.

1. Start MongoDB. In elevated PowerShell run `Start-Service MongoDB` if the service is stopped. Verify with `Get-Service MongoDB`. Without a Windows service, make a local folder and run `mongod --bind_ip 127.0.0.1 --dbpath C:\data\aegis` in a separate terminal. Add the installed MongoDB bin directory to PATH for that command.
2. Run **Setup.bat** once. It installs dependencies, generates keys, creates indexes, seeds products and asks you to create an administrator. Open [the numbered scene guide](docs/gallery.html) alongside the prompt. Choose a 12–128 character password and 3–5 distinct cells in order. Enter cell numbers from 1 to 25 separated by spaces. No default administrator exists.
3. Run **Start.bat**. Keep both windows open. Open [the store](http://localhost:5173) or [admin sign-in](http://localhost:5173/admin/login). Use localhost consistently. The browser login pattern follows the same image landmarks when the scene is mirrored.
4. Register a customer in a separate browser profile if you need both roles at once. The two routes use a shared session cookie. On a later visit start MongoDB and run **Start.bat** again. Stop the app first and then the chain with Ctrl+C.

The batch files are shortcuts to the following commands. Use Command Prompt if PowerShell blocks npm.ps1, or use npm.cmd. Internet is needed for package installation. Built-in visuals and fonts are local.

## Manual setup

Run all npm commands at the repository root.

```powershell
node --version
npm --version
npm ci
npm run setup
npm run seed
npm run admin
```

In terminal 1 start the persistent local ledger.

```powershell
npm run chain
```

Wait for the local chain message. In terminal 2 compile and deploy the contract, run the tests and start development servers.

```powershell
npm run deploy
npm test
npm run build
npm run dev
```

`npm run deploy` reuses an existing deployment and checks its writer. `npm run seed` preserves matching products. The admin command creates a new account and rejects reused identifiers. To start services separately use `npm run dev -w backend` and `npm run dev -w frontend`. The production frontend output is under `frontend/dist` and expects a same-origin reverse proxy from `/api` to Express.

| Service | Local address |
| --- | --- |
| React + Vite | http://localhost:5173 |
| Express | http://localhost:5000/api/products |
| MongoDB / Compass | mongodb://127.0.0.1:27017/ecommerce_security |
| Ethereum RPC | http://127.0.0.1:8545 · chain 1337 |

## Demonstration

- Choose **Sign in → Create account**. Complete the image step, save your profile and browse the collection. Search and category filters combine. The wishlist stays in that browser. The cart stays in MongoDB.
- Add a product, adjust quantity and use simulated checkout. Open **Verify Data Integrity** and compare both SHA-256 values with the transaction and block.
- From **Admin access**, inspect the authentication chart, users, categories and security events. Advance an order from Placed to Processing, Shipped and Delivered. Each approved change has a new on-chain digest. The ledger lists previous versions.
- Follow [the controlled alteration exercise](docs/testing.md) on a disposable database. View [all application screenshots](docs/screenshots.md).

## Implementation phases

| Phase | Files and behavior | Run and verify |
| --- | --- | --- |
| 1 · Environment | Root workspaces, `scripts/setup.js`, `backend/.env.example`, model indexes and catalogue scripts | `npm ci`, `npm run setup` and `npm run seed`. Check nine product documents in Compass. |
| 2 · Protection | `backend/src/services/encryption`, `blockchain/contracts/SecurityAudit.sol` and `blockchain/scripts` implement authenticated encryption, compile, deploy and writer checks | Start `npm run chain` then `npm run deploy`. Run `node --test backend/test/encryption.test.js blockchain/test/contract.test.js`. |
| 3 · Identity | `backend/src/routes/auth.js`, `services/auth`, `middleware/session.js` and `frontend/src/pages/auth` handle registration, image challenge, sessions and roles | `npm run admin` and `node --test backend/test/integration.test.js` with MongoDB running. |
| 4 · Shopping and audit | `backend/src/routes/store.js`, `routes/admin.js` and services for orders and blockchain handle stock, encrypted snapshots, receipts, comparison and event logs | `npm test` runs isolated functional checks including a modified order and unauthorized writes. |
| 5 · Application | `frontend/src/App.jsx`, layouts, context, components and routed pages implement both dashboards and the store | `npm run build` then `npm run dev`. Follow the walkthrough or [browser test](docs/testing.md). |

## Operational notes

- `backend/.env` contains independent AES, JWT, graphical verifier and local writer keys. Protect it and the `.local` directory. Back up the database, chain, deployment and keys together. Never regenerate keys over a database you need. Neither secrets nor development records are in the ZIP.
- Ganache may report a missing native µWS binary and fall back to JavaScript. This worked during testing. For a port conflict stop the earlier process. If an existing contract cannot be found, restore the matching chain and deployment. Do not redeploy over evidence.
- If a password step succeeds but the challenge expires, sign in again. A pending registration can resume for 24 hours. Five consecutive failed checks restrict the account for 15 minutes. A separate IP quota resets after one minute. There is no password or image recovery flow.
- If a write is pending, keep the API and the original chain running. The server retries signed pending records every 30 seconds. Run verification again to refresh the last checked state. A mismatch requires investigation. Changing status cannot silently repair an altered order.
- This is a single-instance academic deployment on loopback. Never expose Ganache or an unauthenticated MongoDB to the network. [Architecture and boundaries](docs/architecture.md) explains limitations and production prerequisites.

## Documentation

[Architecture](docs/architecture.md) · [Database](docs/database.md) · [REST API](docs/api-documentation.md) · [Testing](docs/testing.md) · [Academic report outline](docs/report-outline.md) · [Asset credits](docs/assets.md)
"# E-Commerce-Security-System" 
