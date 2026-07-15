// src/models/patient.ts
import { Model, Sequelize, DataTypes } from "sequelize";
import { auditFields } from "./auditFields";

export default class Patient extends Model {
  public registration_number!: string;
  public name!: string;
  public tel_number!: string;
  public gender!: "Male" | "Female";
  public address!: string | null;
  public condition_description!: string | null;
  public condition!: string | null;
  public registered_date!: Date;

  public created_by!: number | null;
  public updated_by!: number | null;
}

export const PatientMap = (sequelize: Sequelize) => {
  Patient.init(
    {
      registration_number: {
        type: DataTypes.STRING(17),
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      tel_number: {
        type: DataTypes.STRING(20),
        allowNull: false,
        validate: {
          is: /^[0-9]{10}$/,
        },
      },
      gender: {
        type: DataTypes.ENUM("Male", "Female"),
        allowNull: false,
      },
      address: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      condition_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      condition: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      registered_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },

      ...auditFields,
    },
    {
      sequelize,
      tableName: "patients",
      timestamps: false,
    },
  );
};
