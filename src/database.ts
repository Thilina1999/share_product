import { Sequelize } from "sequelize";

import {
  db_dialect,
  db_host,
  db_port,
  db_name,
  db_user,
  db_password,
  db_ssl,
} from "./config";

const sequelize = new Sequelize({
  dialect: db_dialect,
  host: db_host,
  port: db_port,
  database: db_name,
  username: db_user,
  password: db_password,
  timezone: "+05:30",
  logging: false,

  dialectOptions:
    db_ssl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        }
      : undefined,

  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

export default sequelize;