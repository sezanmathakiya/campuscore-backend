import { Router } from "express";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { openapi } from "./openapi.js";

export const docsRoutes = Router();
const require = createRequire(import.meta.url);
const assets = dirname(require.resolve("swagger-ui-dist/package.json"));
docsRoutes.get("/openapi.json", (_req, res) => res.json(openapi));
docsRoutes.get("/init.js", (_req, res) => {
    res.type("application/javascript").send('SwaggerUIBundle({url:"/api/docs/openapi.json",dom_id:"#swagger-ui",persistAuthorization:false,validatorUrl:null,displayRequestDuration:true});');
});
for (const name of ["swagger-ui.css", "swagger-ui-bundle.js"]) {
    docsRoutes.get("/assets/" + name, (_req, res) => res.sendFile(name, { root: assets }));
}
docsRoutes.get("/", (_req, res) => {
    res.type("html").send('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CampusCore API</title><link rel="stylesheet" href="/api/docs/assets/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="/api/docs/assets/swagger-ui-bundle.js"></script><script src="/api/docs/init.js"></script></body></html>');
});
