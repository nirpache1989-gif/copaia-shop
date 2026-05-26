# Security Policy

## Supported versions

This is a starter template. Only the latest commit on `main` is supported. Forks are responsible for tracking their own divergence.

## Reporting a vulnerability

**Do not open a public issue for a security vulnerability.**

Use one of these channels instead:

1. **GitHub Private Vulnerability Reporting** (preferred). On the repository's [Security tab](https://github.com/nirpache1989-gif/copaia-shop/security/advisories/new), click "Report a vulnerability." This creates a private discussion only the maintainers can see.
2. **Email.** Send a message to the maintainer at the address on the [GitHub profile](https://github.com/nirpache1989-gif). Encrypt with PGP if you prefer.

Please include:

- A clear description of the issue.
- The route, endpoint, or file involved.
- A minimal reproduction (curl, browser steps, or a small script).
- The impact (data exposure, privilege escalation, remote code execution, denial of service, etc.).
- Your suggested fix, if you have one.

## Response timeline

- **Acknowledgement:** within 5 business days.
- **Initial triage:** within 14 business days. We will reply with a severity assessment (Critical, High, Medium, Low) and an estimated fix window.
- **Fix and disclosure:** Critical and High severity issues get a fix within 30 days. Medium and Low within 90 days. After the fix ships, we coordinate a public disclosure with you, including credit if you want it.

We do not run a paid bug bounty.

## Scope

The following are in scope for security reports:

- Code in `src/` and `scripts/`.
- Dependency vulnerabilities in `package.json` (please pin to the specific package + version).
- Default configuration that ships with the template (`payload.config.ts`, `next.config.ts`, `.env.example`, `vercel.json`).
- Documentation that leads users to make insecure choices.

The following are **out of scope**:

- Vulnerabilities in transitive dependencies that are not exploitable through this template's actual use of the dependency.
- Issues in forks or modified deployments that diverged from this repo's code.
- Social engineering, physical attacks, denial-of-service via volumetric traffic, or attacks on third-party services this template integrates with (Vercel, Payload Cloud, your chosen payment gateway, etc.).
- Best-practice recommendations without a concrete exploit (please open a regular issue for those).

## Known security-sensitive surfaces

If you are reviewing this template, focus on:

- `src/app/(payload)/api/dev/create-admin/route.ts` — gated on `NODE_ENV !== 'production'`. Verify the gate is intact.
- `src/app/(payload)/api/dev/seed/route.ts` — same.
- `src/lib/payments/index.ts` — the factory fails closed in production if `PAYMENT_PROVIDER` is unset. Verify it.
- `src/payload.config.ts` — `PAYLOAD_SECRET` is required at boot in production-like environments. Verify it.
- `src/app/(payload)/api/webhooks/payment/route.ts` — webhook verification goes through the provider abstraction. Real provider implementations must verify signatures.
- `src/collections/*.ts` — access rules on every collection. Customers must not be able to read other customers' orders, users, or addresses.
- `src/middleware.ts` — locale routing excludes `/admin` and `/api`. Verify the exclusion is intact.

## Acknowledgments

Security researchers who responsibly disclose issues will be listed here.
