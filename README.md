# EnvGuard

**A small, dependency-free CLI for catching environment configuration mistakes before they become deployment problems.**

EnvGuard compares your `.env` file with a committed `.env.example` template. It reports missing keys, duplicate keys, obvious placeholder values, and whether `.env` is tracked by Git. It never prints environment values.

## Why EnvGuard?

Environment files are convenient, but mistakes can expose credentials or break deployments. Keeping real values out of Git and checking configuration early are practical safeguards. See [IBM's secrets-management guidance](https://www.ibm.com/think/topics/secrets-management-developers) and [Sonar's secrets-management overview](https://www.sonarsource.com/resources/library/secrets-management/).

## Requirements

- Node.js 20 or newer
- Git (only needed for the tracked-`.env` check)

## Quick start

Clone this repository, then run:

```bash
npm test
node bin/envguard.js --dir /path/to/your/project
```

To use the command globally from a local checkout:

```bash
npm link
envguard --dir /path/to/your/project
```

## Project setup

Create a `.env.example` containing variable names and safe example values:

```dotenv
PORT=3000
DATABASE_URL=
PAYMENT_API_KEY=
```

Keep your real `.env` local and ignored by Git. EnvGuard checks the template against `.env` in the target directory.

## What it checks

- Missing keys present in `.env.example`
- Duplicate keys in either file
- Common placeholder values such as `replace_me`, `changeme`, and `TODO`
- Whether `.env` is tracked by Git

Exit codes: `0` checks passed, `1` configuration issues found, `2` usage or setup error.

## Security boundaries

EnvGuard is a configuration hygiene helper, **not** a complete secrets scanner or secrets manager. It does not validate whether a credential is real, active, or authorized; it does not scan Git history or arbitrary source files. Never commit real credentials. If a credential is exposed, revoke or rotate it. Use a dedicated secrets scanner and a secrets manager for production workflows.

The report includes variable names only, never values. Do not put real credentials in `.env.example`, issue reports, screenshots, or test fixtures.

## Development

```bash
npm test
npm run check
```

Tests use Node's built-in test runner; there are no runtime dependencies.

## License

MIT. See [LICENSE](LICENSE).
