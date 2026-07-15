// src/service/patientService.ts
import { Op, Transaction, where, fn, col, literal } from "sequelize";
import database from "../database";
import Patient from "../models/patient";
import Appointment from "../models/appointment";
import AppointmentCharge from "../models/appointmentCharge";

type PatientFilters = {
  name?: string;
  phone?: string;
  nextDate?: string;
};

type CreatePatientInput = {
  registration_number: string;
  name: string;
  tel_number: string;
  gender: "Male" | "Female";
  address?: string | null;
  condition_description?: string | null;
  condition?: string | null;
  registered_date?: string | Date;
  current_user_id: number;
};

type CreateAppointmentInput = {
  patient_registration_number: string;
  appointment_date: string;
  appointment_number?: number;
  current_user_id: number;
};

type CreatePatientWithAppointmentInput = {
  registration_number: string;
  name: string;
  tel_number: string;
  condition_description?: string;
  condition?: string;
  registered_date?: string | Date;
  appointment_date: string;
  appointment_number?: number;
  gender?: "Male" | "Female";
  address?: string;
  current_user_id: number;
};

type UpdateLatestAppointmentInput = {
  registration_number: string;
  appointment_date: string;
  appointment_number?: number;
  current_user_id: number;
};

type ChargeInput = {
  charge_name: string;
  charge_amount: number;
  charge_type: "BASE" | "ADDON";
};

type AddPatientChargesInput = {
  registration_number: string;
  registered_date: string | Date;
  charges: ChargeInput[];
  current_user_id: number;
};

type TodayPatientFilters = {
  name?: string;
  phone?: string;
  appointment_number?: string;
  appointment_status?: "attend" | "unattend" | "finish";
  appointment_attributes?: "new" | "old";
};

type UpdatePatientPayload = {
  registration_number: string;
  name?: string;
  tel_number?: string;
  condition?: string;
  condition_description?: string;
  gender?: "Male" | "Female";
  address?: string;
  current_user_id: number;
};

type UpdateAppointmentStatusInput = {
  appointment_id: number;
  appointment_status: "attend" | "unattend" | "finish";
  appointment_attributes?: "new" | "old";
  current_user_id: number;
};

export const getPatientByNationalId = async (
  registration_number: string,
  transaction?: Transaction,
) => {
  return await Patient.findByPk(registration_number, { transaction });
};

export const createPatient = async (
  data: CreatePatientInput,
  transaction?: Transaction,
) => {
  return await Patient.create(
    {
      registration_number: data.registration_number,
      name: data.name,
      tel_number: data.tel_number,
      gender: data.gender,
      address: data.address ?? null,
      condition_description: data.condition_description ?? null,
      condition: data.condition ?? null,
      registered_date: data.registered_date
        ? new Date(data.registered_date)
        : new Date(),

      created_by: data.current_user_id,
      updated_by: data.current_user_id,
    },
    { transaction },
  );
};

export const getNextAppointmentNumber = async (
  appointment_date: string,
  transaction?: Transaction,
) => {
  const latestAppointment = await Appointment.findOne({
    where: {
      appointment_date,
      appointment_attributes: "new",
    },
    order: [["appointment_number", "DESC"]],
    transaction,
  });

  return latestAppointment
    ? Number(latestAppointment.appointment_number) + 1
    : 1;
};

const createAppointmentWithTransaction = async (
  data: CreateAppointmentInput,
  transaction: Transaction,
) => {
  const patient = await Patient.findByPk(data.patient_registration_number, {
    transaction,
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  const currentNewAppointment = await Appointment.findOne({
    where: {
      patient_registration_number: data.patient_registration_number,
      appointment_attributes: "new",
    },
    order: [
      ["registered_date", "DESC"],
      ["id", "DESC"],
    ],
    transaction,
  });

  if (
    currentNewAppointment &&
    currentNewAppointment.appointment_date === data.appointment_date
  ) {
    if (
      data.appointment_number !== undefined &&
      data.appointment_number !== null
    ) {
      currentNewAppointment.appointment_number = Number(
        data.appointment_number,
      );
    }

    currentNewAppointment.updated_by = data.current_user_id;
    await currentNewAppointment.save({ transaction });

    return currentNewAppointment;
  }

  const existingOldAppointmentForSameDate = await Appointment.findOne({
    where: {
      patient_registration_number: data.patient_registration_number,
      appointment_date: data.appointment_date,
      appointment_attributes: "old",
      appointment_status: {
        [Op.in]: ["unattend", "finish", "attend"],
      },
    },
    order: [
      ["registered_date", "DESC"],
      ["id", "DESC"],
    ],
    transaction,
  });

  if (currentNewAppointment && existingOldAppointmentForSameDate) {
    await currentNewAppointment.destroy({ transaction });

    existingOldAppointmentForSameDate.appointment_attributes = "new";
    existingOldAppointmentForSameDate.appointment_status = "unattend";
    existingOldAppointmentForSameDate.updated_by = data.current_user_id;

    if (
      data.appointment_number !== undefined &&
      data.appointment_number !== null
    ) {
      existingOldAppointmentForSameDate.appointment_number = Number(
        data.appointment_number,
      );
    }

    await existingOldAppointmentForSameDate.save({ transaction });

    return existingOldAppointmentForSameDate;
  }

  if (currentNewAppointment) {
    currentNewAppointment.appointment_attributes = "old";
    currentNewAppointment.updated_by = data.current_user_id;
    await currentNewAppointment.save({ transaction });
  }

  const appointmentNumber =
    data.appointment_number ??
    (await getNextAppointmentNumber(data.appointment_date, transaction));

  return await Appointment.create(
    {
      patient_registration_number: data.patient_registration_number,
      appointment_date: data.appointment_date,
      appointment_time: "12:00:00",
      appointment_number: appointmentNumber,
      appointment_status: "unattend",
      appointment_attributes: "new",

      created_by: data.current_user_id,
      updated_by: data.current_user_id,
    },
    { transaction },
  );
};

export const createAppointment = async (
  data: CreateAppointmentInput,
  transaction?: Transaction,
) => {
  if (transaction) {
    return await createAppointmentWithTransaction(data, transaction);
  }

  return await database.transaction(async (newTransaction) => {
    return await createAppointmentWithTransaction(data, newTransaction);
  });
};

export const createPatientWithAppointmentTx = async (
  data: CreatePatientWithAppointmentInput,
) => {
  return await database.transaction(async (transaction) => {
    const existingPatient = await getPatientByNationalId(
      data.registration_number,
      transaction,
    );

    if (existingPatient) {
      throw new Error("Patient already exists with this registration_number");
    }

    if (!data.gender) {
      throw new Error("Gender is required");
    }

    const patient = await createPatient(
      {
        registration_number: data.registration_number,
        name: data.name,
        tel_number: data.tel_number,
        gender: data.gender,
        address: data.address,
        condition_description: data.condition_description,
        condition: data.condition,
        registered_date: data.registered_date,
        current_user_id: data.current_user_id,
      },
      transaction,
    );

    const appointment = await createAppointment(
      {
        patient_registration_number: patient.registration_number,
        appointment_date: data.appointment_date,
        appointment_number:
          data.appointment_number !== undefined &&
          data.appointment_number !== null
            ? Number(data.appointment_number)
            : undefined,
        current_user_id: data.current_user_id,
      },
      transaction,
    );

    return { patient, appointment };
  });
};

export const getPatientsWithAppointments = async (
  limit: number,
  offset: number,
  filters: PatientFilters = {},
) => {
  const patientWhere: Record<string, any> = {};

  if (filters.name) {
    patientWhere.name = {
      [Op.like]: `%${filters.name}%`,
    };
  }

  if (filters.phone) {
    patientWhere.tel_number = {
      [Op.like]: `%${filters.phone}%`,
    };
  }

  const appointmentWhere: Record<string, any> = {
    appointment_attributes: "new",
  };

  let appointmentRequired = false;

  if (filters.nextDate) {
    appointmentWhere.appointment_date = filters.nextDate;
    appointmentRequired = true;
  }

  return await Patient.findAndCountAll({
    where: patientWhere,
    limit,
    offset,
    distinct: true,
    order: [["registered_date", "DESC"]],
    include: [
      {
        model: Appointment,
        as: "appointments",
        required: appointmentRequired,
        where: appointmentWhere,
        attributes: [
          "id",
          "patient_registration_number",
          "appointment_date",
          "appointment_time",
          "appointment_number",
          "appointment_status",
          "appointment_attributes",
          "registered_date",
          "created_by",
          "updated_by",
        ],
      },
    ],
  });
};

export const updateLatestAppointmentByNationalId = async (
  data: UpdateLatestAppointmentInput,
) => {
  return await database.transaction(async (transaction) => {
    const patient = await getPatientByNationalId(
      data.registration_number,
      transaction,
    );

    if (!patient) {
      throw new Error("Patient not found");
    }

    const latestAppointment = await Appointment.findOne({
      where: {
        patient_registration_number: data.registration_number,
      },
      order: [
        ["appointment_date", "DESC"],
        ["appointment_number", "DESC"],
      ],
      transaction,
    });

    if (!latestAppointment) {
      throw new Error("Appointment not found");
    }

    const nextNumber =
      data.appointment_number ??
      (await getNextAppointmentNumber(data.appointment_date, transaction));

    latestAppointment.appointment_date = data.appointment_date;
    latestAppointment.appointment_number = nextNumber;
    latestAppointment.updated_by = data.current_user_id;

    await latestAppointment.save({ transaction });

    return latestAppointment;
  });
};

export const getTotalChargeByPatientNationalId = async (
  registration_number: string,
  transaction?: Transaction,
) => {
  const total = await AppointmentCharge.sum("charge_amount", {
    where: {
      patient_registration_number: registration_number,
    },
    transaction,
  });

  return Number(total || 0);
};

export const addPatientCharges = async (data: AddPatientChargesInput) => {
  return await database.transaction(async (transaction) => {
    const patient = await getPatientByNationalId(
      data.registration_number,
      transaction,
    );

    if (!patient) {
      throw new Error("Patient not found");
    }

    if (!Array.isArray(data.charges) || data.charges.length === 0) {
      throw new Error("Charges array is required");
    }

    const createdCharges = await AppointmentCharge.bulkCreate(
      data.charges.map((charge) => ({
        patient_registration_number: data.registration_number,
        charge_name: charge.charge_name,
        charge_amount: Number(charge.charge_amount || 0),
        charge_type: charge.charge_type,
        registered_date: data.registered_date,

        created_by: data.current_user_id,
        updated_by: data.current_user_id,
      })),
      { transaction },
    );

    return createdCharges;
  });
};

export const getSinglePatientWithChargesByNationalId = async (
  registration_number: string,
) => {
  return await Patient.findOne({
    where: {
      registration_number,
    },
    include: [
      {
        model: AppointmentCharge,
        as: "charges",
        required: false,
      },
    ],
  });
};

export const getLatestRegistrationNumberByPrefix = async (prefix: string) => {
  return await Patient.findOne({
    where: {
      registration_number: {
        [Op.like]: `${prefix}%`,
      },
    },
    order: [
      [
        literal(
          "CAST(SUBSTRING_INDEX(registration_number, '-', -1) AS UNSIGNED)",
        ),
        "DESC",
      ],
      ["registered_date", "DESC"],
    ],
  });
};

export const getTodayPatients = async (
  limit: number,
  offset: number,
  filters: TodayPatientFilters = {},
) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
  }).format(new Date());

  const patientWhere: Record<string, any> = {};

  if (filters.name) {
    patientWhere.name = {
      [Op.like]: `%${filters.name}%`,
    };
  }

  if (filters.phone) {
    patientWhere.tel_number = {
      [Op.like]: `%${filters.phone}%`,
    };
  }

  const appointmentWhere: Record<string, any> = {
    appointment_date: today,
    appointment_attributes: filters.appointment_attributes || "new",
  };

  const appointmentNumber = Number(filters.appointment_number);

  if (!Number.isNaN(appointmentNumber)) {
    appointmentWhere.appointment_number = appointmentNumber;
  }

  if (filters.appointment_status) {
    appointmentWhere.appointment_status = filters.appointment_status;
  }

  return await Patient.findAndCountAll({
    where: patientWhere,
    limit,
    offset,
    distinct: true,
    subQuery: false,
    order: [
      [{ model: Appointment, as: "appointments" }, "appointment_number", "ASC"],
      [{ model: Appointment, as: "appointments" }, "registered_date", "ASC"],
      ["registered_date", "DESC"],
    ],
    include: [
      {
        model: Appointment,
        as: "appointments",
        required: true,
        where: appointmentWhere,
        attributes: [
          "id",
          "patient_registration_number",
          "appointment_date",
          "appointment_time",
          "appointment_number",
          "appointment_status",
          "appointment_attributes",
          "registered_date",
          "created_by",
          "updated_by",
        ],
      },
      {
        model: AppointmentCharge,
        as: "charges",
        required: false,
        separate: true,
        where: where(fn("DATE", col("registered_date")), today),
      },
    ],
  });
};

export const updatePatient = async ({
  registration_number,
  name,
  tel_number,
  condition,
  condition_description,
  gender,
  address,
  current_user_id,
}: UpdatePatientPayload) => {
  const patient = await Patient.findByPk(registration_number);

  if (!patient) {
    throw new Error("Patient not found");
  }

  const updates: Record<string, any> = {};

  if (name !== undefined) {
    updates.name = String(name).trim();
  }

  if (tel_number !== undefined) {
    updates.tel_number = String(tel_number).trim();
  }

  if (condition !== undefined) {
    updates.condition = String(condition).trim();
  }

  if (condition_description !== undefined) {
    updates.condition_description = String(condition_description).trim();
  }

  if (gender !== undefined) {
    const normalizedGender = String(gender).trim();

    if (!["Male", "Female"].includes(normalizedGender)) {
      throw new Error("Gender must be Male or Female");
    }

    updates.gender = normalizedGender as "Male" | "Female";
  }

  if (address !== undefined) {
    updates.address = String(address).trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("No valid fields provided for update");
  }

  updates.updated_by = current_user_id;

  await patient.update(updates);

  return patient;
};

export const updateAppointmentStatus = async ({
  appointment_id,
  appointment_status,
  appointment_attributes,
  current_user_id,
}: UpdateAppointmentStatusInput) => {
  const appointment = await Appointment.findByPk(appointment_id);

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  appointment.appointment_status = appointment_status;

  if (appointment_attributes !== undefined) {
    appointment.appointment_attributes = appointment_attributes;
  }

  appointment.updated_by = current_user_id;

  await appointment.save();

  return appointment;
};

export const getNextFutureAppointmentByPatientRegistrationNumber = async (
  registration_number: string,
  transaction?: Transaction,
) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
  }).format(new Date());

  return await Appointment.findOne({
    where: {
      patient_registration_number: registration_number,
      appointment_attributes: "new",
      appointment_date: {
        [Op.gt]: today,
      },
    },
    order: [
      ["appointment_date", "ASC"],
      ["registered_date", "DESC"],
      ["id", "DESC"],
    ],
    attributes: [
      "id",
      "appointment_date",
      "appointment_time",
      "appointment_number",
      "appointment_status",
      "appointment_attributes",
      "registered_date",
      "created_by",
      "updated_by",
    ],
    transaction,
  });
};

type SmsPatientFilters = {
  name?: string;
  phone?: string;
  appointmentDate?: string;
  appointmentStatus?: "unattend" | "attend" | "finish";
};

export const getPatientsForSMS = async (
  limit: number,
  offset: number,
  filters: SmsPatientFilters = {},
) => {
  const patientWhere: Record<string, any> = {};

  if (filters.name) {
    patientWhere.name = {
      [Op.like]: `%${filters.name}%`,
    };
  }

  if (filters.phone) {
    patientWhere.tel_number = {
      [Op.like]: `%${filters.phone}%`,
    };
  }

  const appointmentWhere: Record<string, any> = {
    appointment_attributes: "new",
  };

  if (filters.appointmentDate) {
    appointmentWhere.appointment_date = filters.appointmentDate;
  }

  if (filters.appointmentStatus) {
    appointmentWhere.appointment_status = filters.appointmentStatus;
  }

  return await Patient.findAndCountAll({
    where: patientWhere,
    limit,
    offset,
    distinct: true,
    order: [
      [{ model: Appointment, as: "appointments" }, "appointment_date", "ASC"],
      [{ model: Appointment, as: "appointments" }, "appointment_number", "ASC"],
      ["registered_date", "DESC"],
    ],
    include: [
      {
        model: Appointment,
        as: "appointments",
        required: true,
        where: appointmentWhere,
        attributes: [
          "id",
          "patient_registration_number",
          "appointment_date",
          "appointment_time",
          "appointment_number",
          "appointment_status",
          "appointment_attributes",
          "registered_date",
          "created_by",
          "updated_by",
        ],
      },
    ],
  });
};
