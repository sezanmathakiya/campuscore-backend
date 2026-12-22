const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(
    path.join(root, file), "utf8"
);

const pkg = JSON.parse(read("package.json"));
const lock = JSON.parse(read("package-lock.json"));

test("CampusCore identity", () => {
    assert.equal(pkg.name, "campuscore-backend");
    assert.equal(pkg.version, "1.0.0");
});

test("Production entry point", () => {
    assert.equal(pkg.main, "dist/server.js");
    assert.ok(fs.existsSync(path.join(root,pkg.main)));
});

test("Prisma versions preserved", () => {
    assert.equal(
        lock.packages["node_modules/prisma"].version,
        "7.10.1"
    );
    assert.equal(
        lock.packages["node_modules/@prisma/client"].version,
        "7.10.1"
    );
});

test("Secure mysql2 version", () => {
    const entries = Object.entries(lock.packages)
        .filter(([name])=>name.endsWith("/mysql2"));

    assert.ok(entries.length > 0);

    for(const [,dependency] of entries) {
        assert.equal(dependency.version,"3.27.0");
    }
});

test("Effect override preserved", () => {
    assert.equal(
        pkg.overrides["@prisma/config"].effect,
        "3.22.1"
    );
});

test("PostgreSQL datasource", () => {
    assert.match(
        read("prisma/schema.prisma"),
        /provider\s*=\s*"postgresql"/
    );
});

test("CampusCore database schema", () => {
    assert.match(
        read("src/config/database.ts"),
        /schema:\s*"campuscore"/
    );
});

test("Migration baseline exists", () => {
    assert.ok(fs.existsSync(path.join(
        root,
        "prisma/migrations/20261222000000_baseline/migration.sql"
    )));
});

test("Migration search path fix", () => {
    assert.doesNotMatch(
        read("prisma/migrations/20261222000000_baseline/migration.sql"),
        /set_config\s*\(\s*'search_path'/
    );
});

test("CampusCore storage configuration", () => {
    const source = read("src/routes/file.routes.ts");
    assert.match(source,/campuscore-files/);
    assert.doesNotMatch(source,/study-files/);
});

test("JWT identity", () => {
    const source = read("src/utils/jwt.ts");
    assert.match(source,/campuscore-api/);
    assert.match(source,/campuscore-client/);
});

test("Email branding", () => {
    const source = read("src/services/email.service.ts");
    assert.match(source,/CampusCore/);
    assert.doesNotMatch(source,/StudyMate/i);
});

test("Environment file ignored", () => {
    assert.match(
        read(".gitignore"),
        /^\s*\.env\s*$/m
    );
});