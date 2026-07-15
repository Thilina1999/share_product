// src/controller/patientController.ts
import { Request, Response } from "express";
import * as patientService from "../service/patientService";
import { AuthRequest } from "../middleware/authenticationMiddleware";

const normalizeQueryValue = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();

  if (!trimmed) return undefined;
  if (trimmed.toLowerCase() === "null") return undefined;
  if (trimmed.toLowerCase() === "undefined") return undefined;

  return trimmed;
};

const getCurrentUserId = (req: AuthRequest): number | null => {
  const userId = Number(req.user?.id);

  if (!Number.isFinite(userId) || userId <= 0) {
    return null;
  }

  return userId;
};

export const createPatientWithAppointment = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      res.status(401).json({
        message: "Unauthorized",
      });
      return;
    }

    const {
      registration_number,
      name,
      tel_number,
      condition_description,
      condition,
      registered_date,
      appointment_date,
      appointment_number,
      gender,
      address,
    } = req.body;

    if (
      !registration_number ||
      !name ||
      !tel_number ||
      !appointment_date ||
      !gender
    ) {
      res.status(400).json({
        message:
          "registration_number, name, tel_number, gender, and appointment_date are required",
      });
      return;
    }

    const result = await patientService.createPatientWithAppointmentTx({
      registration_number,
      name,
      tel_number,
      condition_description,
      condition,
      registered_date,
      appointment_date,
      appointment_number,
      gender,
      address,
      current_user_id,
    });

    res.status(201).json({
      message: "Patient and appointment created successfully",
      patient: result.patient,
      appointment: result.appointment,
    });
  } catch (error: any) {
    const message = error?.message || "Error creating patient and appointment";

    if (
      message.includes("Patient already exists") ||
      message.includes("Appointment number already exists")
    ) {
      res.status(409).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};

export const getNextAppointmentNumber = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const appointment_date = normalizeQueryValue(req.query.appointment_date);

    if (!appointment_date) {
      res.status(400).json({
        message: "appointment_date is required",
      });
      return;
    }

    const appointment_number =
      await patientService.getNextAppointmentNumber(appointment_date);

    res.status(200).json({
      appointment_date,
      appointment_number,
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({
      message: error?.message || "Failed to get next appointment number",
    });
  }
};

export const getPatients = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const per_page = parseInt(req.query.per_page as string, 10) || 10;
    const offset = (page - 1) * per_page;

    const filters = {
      name: normalizeQueryValue(req.query.name),
      phone: normalizeQueryValue(req.query.phone),
      nextDate: normalizeQueryValue(req.query.nextDate),
    };

    const result = await patientService.getPatientsWithAppointments(
      per_page,
      offset,
      filters,
    );

    const formatted = await Promise.all(
      result.rows.map(async (patient: any) => {
        const latestAppointment = patient.appointments?.[0] || null;

        const totalCharge =
          await patientService.getTotalChargeByPatientNationalId(
            patient.registration_number,
          );

        return {
          registration_number: patient.registration_number,
          name: patient.name,
          tel_number: patient.tel_number,
          condition_description: patient.condition_description,
          condition: patient.condition,
          gender: patient.gender,
          address: patient.address,
          created_by: patient.created_by ?? null,
          updated_by: patient.updated_by ?? null,

          appointment_id: latestAppointment?.id ?? null,
          appointment_date: latestAppointment?.appointment_date ?? null,
          appointment_time: latestAppointment?.appointment_time ?? null,
          appointment_number: latestAppointment?.appointment_number ?? null,
          appointment_status: latestAppointment?.appointment_status ?? null,
          appointment_created_by: latestAppointment?.created_by ?? null,
          appointment_updated_by: latestAppointment?.updated_by ?? null,

          total_charge: totalCharge,
        };
      }),
    );

    res.status(200).json({
      data: formatted,
      pagination: {
        total: result.count,
        page,
        per_page,
        total_pages: Math.ceil(result.count / per_page),
      },
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({
      message: error?.message || "Failed to retrieve patients",
    });
  }
};

export const updateNextAppointment = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      res.status(401).json({
        message: "Unauthorized",
      });
      return;
    }

    const { registration_number, appointment_date, appointment_number } =
      req.body;

    if (!registration_number || !appointment_date) {
      res.status(400).json({
        message: "registration_number and appointment_date are required",
      });
      return;
    }

    const appointment = await patientService.createAppointment({
      patient_registration_number: registration_number,
      appointment_date,
      appointment_number:
        appointment_number !== undefined &&
        appointment_number !== null &&
        appointment_number !== ""
          ? Number(appointment_number)
          : undefined,
      current_user_id,
    });

    res.status(200).json({
      message: "Next appointment updated successfully",
      appointment,
    });
  } catch (error: any) {
    const message = error?.message || "Failed to update next appointment";

    if (
      message.includes("Patient not found") ||
      message.includes("Appointment not found")
    ) {
      res.status(404).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};

export const addPatientCharges = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      res.status(401).json({
        message: "Unauthorized",
      });
      return;
    }

    const { registration_number, registered_date, charges } = req.body;

    if (!registration_number) {
      res.status(400).json({
        message: "registration_number is required",
      });
      return;
    }

    if (!registered_date) {
      res.status(400).json({
        message: "registered_date is required",
      });
      return;
    }

    if (!Array.isArray(charges) || charges.length === 0) {
      res.status(400).json({
        message: "charges array is required",
      });
      return;
    }

    const result = await patientService.addPatientCharges({
      registration_number: String(registration_number),
      registered_date,
      charges: charges.map((charge: any) => ({
        charge_name: charge.charge_name,
        charge_amount: Number(charge.charge_amount || 0),
        charge_type: charge.charge_type,
      })),
      current_user_id,
    });

    res.status(201).json({
      message: "Patient charges added successfully",
      data: result,
    });
  } catch (error: any) {
    const message = error?.message || "Failed to add patient charges";

    if (message.includes("Patient not found")) {
      res.status(404).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};

export const getPatientByNationalIdPost = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { registration_number } = req.body;

    if (!registration_number) {
      res.status(400).json({
        message: "registration_number is required",
      });
      return;
    }

    const patient =
      await patientService.getSinglePatientWithChargesByNationalId(
        String(registration_number),
      );

    if (!patient) {
      res.status(404).json({
        message: "Patient not found",
      });
      return;
    }

    const charges = ((patient as any).charges ?? []).map((charge: any) => ({
      id: charge.id,
      patient_registration_number: charge.patient_registration_number,
      charge_name: charge.charge_name,
      charge_amount: Number(charge.charge_amount || 0),
      charge_type: charge.charge_type,
      registered_date: charge.registered_date,
      created_by: charge.created_by ?? null,
      updated_by: charge.updated_by ?? null,
    }));

    const totalCharge = charges.reduce(
      (sum: number, charge: any) => sum + Number(charge.charge_amount || 0),
      0,
    );

    res.status(200).json({
      data: {
        registration_number: patient.registration_number,
        name: patient.name,
        tel_number: patient.tel_number,
        condition_description: (patient as any).condition_description,
        condition: patient.condition,
        gender: patient.gender,
        address: patient.address,
        registered_date: patient.registered_date,
        created_by: (patient as any).created_by ?? null,
        updated_by: (patient as any).updated_by ?? null,
        total_charge: totalCharge,
        charges,
      },
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({
      message: error?.message || "Failed to retrieve patient",
    });
  }
};

export const getNextRegistrationNumber = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const prefix = `REG-${year}${month}-`;

    const latestPatient =
      await patientService.getLatestRegistrationNumberByPrefix(prefix);

    let registration_number = `${prefix}00001`;

    if (latestPatient?.registration_number) {
      const latestRegistrationNumber = String(
        latestPatient.registration_number,
      );

      const latestSequence = Number(
        latestRegistrationNumber.split("-").pop() || "0",
      );

      const nextSequence = latestSequence + 1;

      if (nextSequence > 99999) {
        res.status(400).json({
          message: "Monthly registration number limit reached",
        });
        return;
      }

      registration_number = `${prefix}${String(nextSequence).padStart(5, "0")}`;
    }

    res.status(200).json({
      registration_number,
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({
      message: error?.message || "Failed to get next registration number",
    });
  }
};

export const getTodayPatients = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const per_page = parseInt(req.query.per_page as string, 10) || 10;
    const offset = (page - 1) * per_page;

    const appointment_status_raw = normalizeQueryValue(
      req.query.appointment_status,
    );

    const appointment_attributes_raw = normalizeQueryValue(
      req.query.appointment_attributes,
    );

    const allowedAttributes = ["new", "old"] as const;
    const allowedStatuses = ["attend", "unattend", "finish"] as const;

    const appointment_status = allowedStatuses.includes(
      appointment_status_raw as (typeof allowedStatuses)[number],
    )
      ? (appointment_status_raw as "attend" | "unattend" | "finish")
      : undefined;

    const appointment_attributes = allowedAttributes.includes(
      appointment_attributes_raw as (typeof allowedAttributes)[number],
    )
      ? (appointment_attributes_raw as "new" | "old")
      : undefined;

    const filters = {
      name: normalizeQueryValue(req.query.name),
      phone: normalizeQueryValue(req.query.phone),
      appointment_number: normalizeQueryValue(req.query.appointment_number),
      appointment_status,
      appointment_attributes,
    };

    const result = await patientService.getTodayPatients(
      per_page,
      offset,
      filters,
    );

    const formatted = await Promise.all(
      result.rows.map(async (patient: any) => {
        const appointment = patient.appointments?.[0] || null;
        const chargeDetails = Array.isArray(patient.charges)
          ? patient.charges.map((charge: any) => ({
              id: charge.id,
              charge_name: charge.charge_name,
              charge_amount: Number(charge.charge_amount || 0),
              charge_type: charge.charge_type,
              registered_date: charge.registered_date || null,
              created_by: charge.created_by ?? null,
              updated_by: charge.updated_by ?? null,
            }))
          : [];

        const todayTotalCharge = chargeDetails.reduce(
          (sum: number, charge: any) => sum + Number(charge.charge_amount || 0),
          0,
        );

        const nextAppointment =
          await patientService.getNextFutureAppointmentByPatientRegistrationNumber(
            patient.registration_number,
          );

        return {
          registration_number: patient.registration_number,
          name: patient.name,
          tel_number: patient.tel_number,
          condition: patient.condition,
          condition_description: patient.condition_description,
          gender: patient.gender,
          address: patient.address,
          created_by: patient.created_by ?? null,
          updated_by: patient.updated_by ?? null,

          appointment_id: appointment?.id || null,
          appointment_date: appointment?.appointment_date || null,
          appointment_time: appointment?.appointment_time || null,
          appointment_number: appointment?.appointment_number || null,
          appointment_status: appointment?.appointment_status || null,
          appointment_attributes: appointment?.appointment_attributes || null,
          appointment_created_by: appointment?.created_by ?? null,
          appointment_updated_by: appointment?.updated_by ?? null,

          next_appointment_id: nextAppointment?.id || null,
          next_appointment_date: nextAppointment?.appointment_date || null,
          next_appointment_time: nextAppointment?.appointment_time || null,
          next_appointment_number: nextAppointment?.appointment_number || null,

          total_charge: todayTotalCharge,
          charge_details: chargeDetails,
        };
      }),
    );

    res.status(200).json({
      data: formatted,
      pagination: {
        total: result.count,
        page,
        per_page,
        total_pages: Math.ceil(result.count / per_page),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      message: error?.message || "Failed to load today patients",
    });
  }
};

export const updatePatient = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      res.status(401).json({
        message: "Unauthorized",
      });
      return;
    }

    const {
      registration_number,
      name,
      tel_number,
      condition,
      condition_description,
      gender,
      address,
    } = req.body;

    if (!registration_number) {
      res.status(400).json({
        message: "registration number is required",
      });
      return;
    }

    const result = await patientService.updatePatient({
      registration_number,
      name,
      tel_number,
      condition,
      condition_description,
      gender,
      address,
      current_user_id,
    });

    res.status(200).json({
      message: "Patient updated successfully",
      data: result,
    });
  } catch (error: any) {
    const message = error?.message || "Failed to update patient";

    if (message.includes("Patient not found")) {
      res.status(404).json({ message });
      return;
    }

    if (message.includes("No valid fields")) {
      res.status(400).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};

export const updateAppointmentStatus = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      res.status(401).json({
        message: "Unauthorized",
      });
      return;
    }

    const { appointment_id, appointment_status, appointment_attributes } =
      req.body;

    if (!appointment_id) {
      res.status(400).json({
        message: "appointment_id is required",
      });
      return;
    }

    const allowedStatuses = ["attend", "unattend", "finish"] as const;
    const allowedAttributes = ["new", "old"] as const;

    if (
      !appointment_status ||
      !allowedStatuses.includes(
        appointment_status as (typeof allowedStatuses)[number],
      )
    ) {
      res.status(400).json({
        message: "appointment_status must be attend, unattend, or finish",
      });
      return;
    }

    if (
      appointment_attributes !== undefined &&
      appointment_attributes !== null &&
      appointment_attributes !== "" &&
      !allowedAttributes.includes(
        appointment_attributes as (typeof allowedAttributes)[number],
      )
    ) {
      res.status(400).json({
        message: "appointment_attributes must be new or old",
      });
      return;
    }

    const result = await patientService.updateAppointmentStatus({
      appointment_id: Number(appointment_id),
      appointment_status,
      appointment_attributes:
        appointment_attributes !== undefined &&
        appointment_attributes !== null &&
        appointment_attributes !== ""
          ? appointment_attributes
          : undefined,
      current_user_id,
    });

    res.status(200).json({
      message: "Appointment status updated successfully",
      data: result,
    });
  } catch (error: any) {
    const message = error?.message || "Failed to update appointment status";

    if (message.includes("Appointment not found")) {
      res.status(404).json({ message });
      return;
    }

    console.error(error);
    res.status(500).json({ message });
  }
};

export const getPatientsForSMS = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const per_page = parseInt(req.query.per_page as string, 10) || 10;
    const offset = (page - 1) * per_page;

    const allowedStatuses = ["attend", "unattend", "finish"] as const;
    const appointment_status_raw = normalizeQueryValue(
      req.query.appointmentStatus,
    );

    const appointmentStatus = allowedStatuses.includes(
      appointment_status_raw as (typeof allowedStatuses)[number],
    )
      ? (appointment_status_raw as "attend" | "unattend" | "finish")
      : undefined;

    const filters = {
      name: normalizeQueryValue(req.query.name),
      phone: normalizeQueryValue(req.query.phone),
      appointmentDate: normalizeQueryValue(req.query.appointmentDate),
      appointmentStatus,
    };

    const result = await patientService.getPatientsForSMS(
      per_page,
      offset,
      filters,
    );

    const formatted = result.rows.map((patient: any) => {
      const appointment = patient.appointments?.[0] || null;

      return {
        registration_number: patient.registration_number,
        name: patient.name,
        tel_number: patient.tel_number,
        appointment_id: appointment?.id ?? null,
        appointment_date: appointment?.appointment_date ?? null,
        appointment_time: appointment?.appointment_time ?? null,
        appointment_number: appointment?.appointment_number ?? null,
        appointment_status: appointment?.appointment_status ?? null,
        appointment_created_by: appointment?.created_by ?? null,
        appointment_updated_by: appointment?.updated_by ?? null,
      };
    });

    res.status(200).json({
      data: formatted,
      pagination: {
        total: result.count,
        page,
        per_page,
        total_pages: Math.ceil(result.count / per_page),
      },
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({
      message: error?.message || "Failed to retrieve SMS patients",
    });
  }
};

export const getTodayUnattendNewPatients = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const per_page = parseInt(req.query.per_page as string, 10) || 10;
    const offset = (page - 1) * per_page;

    const result = await patientService.getTodayPatients(
      per_page,
      offset,
      {
      appointment_status: "unattend",
      appointment_attributes: "new",
      },
    );

    const formatted = await Promise.all(
      result.rows.map(async (patient: any) => {
        const appointment = patient.appointments?.[0] || null;

        return {
          registration_number: patient.registration_number,
          name: patient.name,
          tel_number: patient.tel_number,
          condition: patient.condition,
          condition_description: patient.condition_description,
          gender: patient.gender,
          address: patient.address,
          created_by: patient.created_by ?? null,
          updated_by: patient.updated_by ?? null,

          appointment_id: appointment?.id || null,
          appointment_date: appointment?.appointment_date || null,
          appointment_time: appointment?.appointment_time || null,
          appointment_number: appointment?.appointment_number || null,
          appointment_created_by: appointment?.created_by ?? null,
          appointment_updated_by: appointment?.updated_by ?? null,
        };
      }),
    );

    res.status(200).json({
      data: formatted,
      pagination: {
        total: result.count,
        page,
        per_page,
        total_pages: Math.ceil(result.count / per_page),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      message: error?.message || "Failed to load today unattend new patients",
    });
  }
};
