import "dotenv/config";
import fs from "fs";
import path from "path";
import pool from "../db/db";

const MIGRATIONS_DIR = path.join(__dirname, "..", "db", "migrations");

async function migrate() {
    const client = await pool.connect();
    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                name TEXT PRIMARY KEY,
                applied_at TIMESTAMP DEFAULT NOW()
            )
        `);

        const { rows } = await client.query<{ name: string }>(
            "SELECT name FROM schema_migrations"
        );
        const applied = new Set(rows.map((r) => r.name));

        const files = fs
            .readdirSync(MIGRATIONS_DIR)
            .filter((f) => f.endsWith(".sql"))
            .sort();

        for (const file of files) {
            if (applied.has(file)) {
                console.log(`skip   ${file}`);
                continue;
            }

            const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");

            await client.query("BEGIN");
            try {
                await client.query(sql);
                await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
                await client.query("COMMIT");
                console.log(`apply  ${file}`);
            } catch (err) {
                await client.query("ROLLBACK");
                // eslint-disable-next-line preserve-caught-error
                throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
            }
        }

        console.log("Migrations complete");
    } finally {
        client.release();
        await pool.end();
    }
}

migrate().catch((err) => {
    console.error(err);
    process.exit(1);
});