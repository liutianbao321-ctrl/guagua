# Security Policy

## Supported scope

The community preview is supported for local, single-user development only. It is not hardened for direct public deployment.

Known production features that are intentionally absent include authentication, tenant isolation, API quotas, abuse prevention, audit logging and account-level data deletion.

## Reporting a vulnerability

Use the repository's private GitHub Security Advisory reporting feature. Do not open a public Issue containing credentials, personal data, exploit steps or an unpatched vulnerability.

Include the affected version, reproduction conditions, impact and a minimal proof of concept. Please allow maintainers reasonable time to investigate before public disclosure.

## Credential handling

- Keep secrets in `.env`; never add them to source files, screenshots, Issues or logs.
- Rotate a credential immediately if it is accidentally exposed.
- Run a secret scanner before publishing a fork.
- Do not commit local databases or uploaded user files.

