# Security Policy

## Supported Versions

We support the latest release of `@jwcarman/a2ui-chakra` and `@jwcarman/a2ui-chakra-charts`, and ship security fixes
in a new release.

| Version | Supported |
| ------- | --------- |
| Latest  | Yes       |
| Older   | No        |

## What Counts

This library draws whatever an agent sends, so its security issues include more than crashes. For example:
- Agent-supplied text, Markdown or props that run script or inject markup (XSS), or a link, image or media URL with an
  unsafe scheme such as `javascript:`
- A component, prop or data model that makes the page show something other than the data says, in a way that misleads
  the user (a value written to a different path than shown, a hidden field submitted)
- An input that writes a different value than the user entered or saw, such as an amount read as a different number
- Messages or data that hang or crash the host page (ReDoS, prototype pollution, unbounded rendering)

## Reporting a Vulnerability

**Please DO NOT report security vulnerabilities through public GitHub issues, pull requests, or discussions.**

Instead, please report via:
- **GitHub Security Advisories**: https://github.com/jwcarman/a2ui-chakra/security/advisories/new (preferred)
- **Direct contact**: @jwcarman on GitHub

Include the following information:
- Detailed description of the vulnerability
- Steps to reproduce it (the A2UI messages and data are ideal)
- Potential impact
- Any known workarounds or mitigations
- Whether the vulnerability is publicly known
- Affected versions (if known)

## Our Response Process

1. **Acknowledgment**: We will acknowledge receipt of your report within **3 business days**
2. **Investigation**: We will investigate and validate the issue
3. **Fix Development**: We aim to release a fix within **7-14 business days** for critical issues
4. **Disclosure**: We will work with you to determine an appropriate disclosure timeline
5. **Credit**: We will publicly acknowledge reporters (if desired) in security advisories

## Security Commitments

- Handle all reports confidentially
- Keep you informed throughout the process
- Publish security advisories with CVSS scoring when appropriate
- Issue patches or provide mitigation guidance
- Credit researchers in advisories (upon request)
