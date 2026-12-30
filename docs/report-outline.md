# Academic report outline

**Enhancing E-Commerce Security Through Blockchain-Integrated Encryption and Graphical Pixel Authentication**

1. **Abstract** — Define the customer-data and record-integrity problem. Summarize the application, controls, experiment and measured results. Separate local demonstrations from production claims.
2. **Introduction** — Motivate confidential delivery data, unauthorized order changes and sign-in protection. State the research question, objectives, scope and ethical use of synthetic records.
3. **Literature review** — Compare password hashing, graphical knowledge checks, authenticated encryption, conventional audit logs and ledger commitments. Discuss observation risk and local validator trust.
4. **Requirements and threat model** — Identify customers, administrators, protected fields, trust boundaries, role checks, failure states and availability assumptions. Include a requirements-to-tests matrix.
5. **System design** — Insert the architecture diagram, database relations, enrollment and login sequence, signed pending-write lifecycle and protected order format.
6. **Implementation** — Describe React routing, Canvas coordinate mapping, Argon2id, key separation, IV generation, authenticated decryption, SHA-256 canonicalization, Solidity writer checks, ethers.js and dashboard queries.
7. **Methodology** — Document OS, dependency versions and hardware. Use fresh test accounts and isolated records. Specify expected results before running each scenario in testing.md.
8. **Results** — Include the genuine Verified and Tampered screenshots, transaction receipts, authentication failures and automated test counts. Measure latency, gas and task completion on the evaluation machine before reporting those values.
9. **Discussion** — Explain which controls prevent disclosure and which detect changes. Consider replay, observation, ledger outage, user errors, operational cost and limitations of two knowledge checks.
10. **Conclusion and future work** — Review objectives, independent validation, WebAuthn, key management, accessibility, transactional checkout and deployment beyond a single machine.
11. **References and appendices** — Provide primary documentation, API contracts, schema diagrams, installation steps, test logs and a redacted screenshot appendix. Exclude secrets, real personal data and pattern sequences.

## Suggested evaluation table

| Scenario | Expected evidence | Measured result |
| --- | --- | --- |
| Valid checkout | Encrypted order and matching on-chain digest | Verified in browser test |
| Direct status alteration | Mismatch and audit event | Tampered in browser and integration tests |
| Restored snapshot | Matching digest and retained history | Verified in browser test |
| Consumed challenge | No new session | Rejected by integration test |
| Unauthorized writer | Contract write rejected | Rejected by Solidity test |
| Performance and usability | Timed trials and user feedback | Requires separate measurement |

