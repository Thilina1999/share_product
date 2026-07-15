// src/models/smsTemplate.ts
import { DataTypes, Model, Sequelize } from "sequelize";
import { auditFields } from "./auditFields";

export default class SmsTemplate extends Model {
  public id!: number;
  public template_key!: string;
  public language!: "en" | "si";
  public name!: string;
  public body!: string;
  public is_active!: boolean;
  public created_at!: Date;
  public updated_at!: Date;

  public created_by!: number | null;
  public updated_by!: number | null;
}

export const SmsTemplateMap = (sequelize: Sequelize) => {
  SmsTemplate.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      template_key: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      language: {
        type: DataTypes.ENUM("en", "si"),
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      body: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },

      ...auditFields,
    },
    {
      sequelize,
      tableName: "sms_templates",

      // Important for Sinhala text
      charset: "utf8mb4",
      collate: "utf8mb4_unicode_ci",

      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      indexes: [
        {
          unique: true,
          fields: ["template_key", "language"],
        },
      ],
    },
  );
};