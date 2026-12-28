// service/main.ts
if (process.env.OPENCHAMBER_SERVICE_PORT === undefined && process.env.OPENCHAMBER_SERVICE_TOKEN === undefined) {}
var implementation = new URL("./服务.js", import.meta.url).href;
await import(implementation);
