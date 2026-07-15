import * as dotenv from "dotenv";
import type { Dialect } from "sequelize";

dotenv.config({
  path: `${__dirname}/../.env`,
});

export const port = Number(process.env.API_PORT ?? 3001);

const dialect = process.env.DB_DIALECT?.trim() ?? "mysql";

if (!["mysql", "postgres"].includes(dialect)) {
  throw new Error(`Unsupported DB_DIALECT: ${dialect}`);
}

export const db_dialect = dialect as Dialect;
export const db_host = process.env.DB_HOST?.trim() ?? "";
export const db_port = Number(process.env.DB_PORT);
export const db_name = process.env.DB_NAME?.trim() ?? "";
export const db_user = process.env.DB_USER?.trim() ?? "";
export const db_password = process.env.DB_PASSWORD ?? "";
export const db_ssl = process.env.DB_SSL === "true";