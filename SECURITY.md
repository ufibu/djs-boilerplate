# Security policy

## Supported versions

Only the latest release on npm gets fixes. If you're on an older version, update first and check the problem is still there.

## Reporting a vulnerability

Please don't open a public issue for security problems. Report them privately through GitHub instead:
[Report a vulnerability](https://github.com/ufibu/djs-boilerplate/security/advisories/new)

Include the version, the options you picked, and what an attacker could do with it. I'll reply within a week, and once it's fixed I'll publish an advisory and credit you unless you'd rather stay anonymous.

## What counts

- The CLI doing something unsafe on your machine, e.g. writing outside the project folder.
- Generated bots that ship with an unsafe default, e.g. `.env` not git-ignored, or a template that shows server data to members who shouldn't see it.

Bugs in discord.js, mongoose or other dependencies should go to those projects. If our template uses one in an unsafe way, that one is ours.
