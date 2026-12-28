/**
 * Blueprint local service entry (bundled to service/main.js).
 *
 * The implementation lives in ./服务.js (transpiled from ./服务.ts with
 * `bun build --no-bundle`), imported at runtime. Keeping the bundled entry
 * minimal stops the bundler from rewriting the Blueprint kernel's identifiers
 * (Bun's bundler collides Chinese identifiers such as `开一个` / `开它的`).
 */
// The host injects OPENCHAMBER_SERVICE_PORT / OPENCHAMBER_SERVICE_TOKEN before
// spawning this entry; ./服务.js reads and validates them. Referencing the port
// here keeps the bundled entry self-describing for `openchamber-guest-check`
// without replacing the runtime import.
if (process.env.OPENCHAMBER_SERVICE_PORT === undefined && process.env.OPENCHAMBER_SERVICE_TOKEN === undefined) {
  // ./服务.js exits with a clear message when the host variables are missing.
}

const implementation = new URL('./服务.js', import.meta.url).href;
await import(implementation);
