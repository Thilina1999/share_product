// src/models/relations.ts
import Patient from "./patient";
import Appointment from "./appointment";
import AppointmentCharge from "./appointmentCharge";
import User from "./user";
import SmsTemplate from "./smsTemplate";

export const applyRelations = () => {
  Patient.hasMany(Appointment, {
    foreignKey: "patient_registration_number",
    sourceKey: "registration_number",
    as: "appointments",
  });

  Appointment.belongsTo(Patient, {
    foreignKey: "patient_registration_number",
    targetKey: "registration_number",
    as: "patient",
  });

  Patient.hasMany(AppointmentCharge, {
    foreignKey: "patient_registration_number",
    sourceKey: "registration_number",
    as: "charges",
  });

  AppointmentCharge.belongsTo(Patient, {
    foreignKey: "patient_registration_number",
    targetKey: "registration_number",
    as: "patient",
  });

  Patient.belongsTo(User, {
    foreignKey: "created_by",
    as: "createdByUser",
    constraints: false,
  });

  Patient.belongsTo(User, {
    foreignKey: "updated_by",
    as: "updatedByUser",
    constraints: false,
  });

  Appointment.belongsTo(User, {
    foreignKey: "created_by",
    as: "createdByUser",
    constraints: false,
  });

  Appointment.belongsTo(User, {
    foreignKey: "updated_by",
    as: "updatedByUser",
    constraints: false,
  });

  AppointmentCharge.belongsTo(User, {
    foreignKey: "created_by",
    as: "createdByUser",
    constraints: false,
  });

  AppointmentCharge.belongsTo(User, {
    foreignKey: "updated_by",
    as: "updatedByUser",
    constraints: false,
  });

  SmsTemplate.belongsTo(User, {
    foreignKey: "created_by",
    as: "createdByUser",
    constraints: false,
  });

  SmsTemplate.belongsTo(User, {
    foreignKey: "updated_by",
    as: "updatedByUser",
    constraints: false,
  });

  User.hasMany(Patient, {
    foreignKey: "created_by",
    as: "createdPatients",
    constraints: false,
  });

  User.hasMany(Patient, {
    foreignKey: "updated_by",
    as: "updatedPatients",
    constraints: false,
  });

  User.hasMany(Appointment, {
    foreignKey: "created_by",
    as: "createdAppointments",
    constraints: false,
  });

  User.hasMany(Appointment, {
    foreignKey: "updated_by",
    as: "updatedAppointments",
    constraints: false,
  });

  User.hasMany(AppointmentCharge, {
    foreignKey: "created_by",
    as: "createdAppointmentCharges",
    constraints: false,
  });

  User.hasMany(AppointmentCharge, {
    foreignKey: "updated_by",
    as: "updatedAppointmentCharges",
    constraints: false,
  });

  User.hasMany(SmsTemplate, {
    foreignKey: "created_by",
    as: "createdSmsTemplates",
    constraints: false,
  });

  User.hasMany(SmsTemplate, {
    foreignKey: "updated_by",
    as: "updatedSmsTemplates",
    constraints: false,
  });
};
