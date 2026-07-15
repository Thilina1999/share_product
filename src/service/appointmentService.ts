import { fn, col, Op, where } from "sequelize";
import AppointmentCharge from "../models/appointmentCharge";
import Appointment from "../models/appointment";

export const deleteAppointmentChargesByDate = async (
  registrationNumber: string,
  inputDate: string,
) => {
  const parsedDate = new Date(inputDate);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Invalid date");
  }

  const formattedDate = [
    parsedDate.getFullYear(),
    String(parsedDate.getMonth() + 1).padStart(2, "0"),
    String(parsedDate.getDate()).padStart(2, "0"),
  ].join("-");

  const start = new Date(`${formattedDate}T00:00:00.000+05:30`);
  const end = new Date(`${formattedDate}T23:59:59.999+05:30`);

  const deletedCount = await AppointmentCharge.destroy({
    where: {
      patient_registration_number: registrationNumber,
      registered_date: {
        [Op.between]: [start, end],
      },
    },
  });

  return {
    deletedCount,
    registration_number: registrationNumber,
    date: formattedDate,
  };
};

export const getTodaySummary = async () => {
  const todaySriLanka = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const rows = await Appointment.findAll({
    where: {
      appointment_date: todaySriLanka,
    },
    attributes: ["appointment_status", "appointment_attributes"],
    raw: true,
  });

  const summary = {
    completed: 0,
    waiting: 0,
    unattended: 0,
    total: 0,
  };

  for (const row of rows as any[]) {
    const status = row.appointment_status;
    const attribute = row.appointment_attributes;

    if (status === "unattend" && attribute === "new") {
      summary.unattended += 1;
      summary.total += 1;
    }

    if (status === "attend" && (attribute === "new" || attribute === "old")) {
      summary.waiting += 1;
      summary.total += 1;
    }

    if (status === "finish" && attribute === "old") {
      summary.completed += 1;
      summary.total += 1;
    }
  }

  return summary;
};