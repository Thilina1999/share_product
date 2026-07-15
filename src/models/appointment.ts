// src/models/appointment.ts
import { Model, Sequelize, DataTypes } from "sequelize";
import { auditFields } from "./auditFields";

export type AppointmentStatus = "attend" | "unattend" | "finish";
export type AppointmentAttributes = "new" | "old";

export default class Appointment extends Model {
  public id!: number;
  public patient_registration_number!: string;
  public appointment_date!: string;
  public appointment_time!: string;
  public appointment_number!: number;
  public appointment_status!: AppointmentStatus;
  public appointment_attributes!: AppointmentAttributes;
  public registered_date!: Date;

  public created_by!: number | null;
  public updated_by!: number | null;
}

export const AppointmentMap = (sequelize: Sequelize) => {
  Appointment.init(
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
      appointment_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      appointment_time: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      appointment_number: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      appointment_status: {
        type: DataTypes.ENUM("attend", "unattend", "finish"),
        allowNull: false,
        defaultValue: "unattend",
      },
      appointment_attributes: {
        type: DataTypes.ENUM("new", "old"),
        allowNull: false,
        defaultValue: "new",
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
      tableName: "appointments",
      timestamps: false,
    },
  );
};
