// src/models/appointmentCharge.ts
import { Model, Sequelize, DataTypes } from "sequelize";
import { auditFields } from "./auditFields";

export default class AppointmentCharge extends Model {
  public id!: number;
  public patient_registration_number!: string;
  public charge_name!: string;
  public charge_amount!: number;
  public charge_type!: "BASE" | "ADDON";
  public registered_date!: Date;

  public created_by!: number | null;
  public updated_by!: number | null;
}

export const AppointmentChargeMap = (sequelize: Sequelize) => {
  AppointmentCharge.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      patient_registration_number: {
        type: DataTypes.STRING(17),
        allowNull: false,
      },
      charge_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      charge_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      charge_type: {
        type: DataTypes.ENUM("BASE", "ADDON"),
        allowNull: false,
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
      tableName: "appointment_charges",
      timestamps: false,
    },
  );
};
