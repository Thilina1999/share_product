import sequelize from "../database";
import Schedule from "../models/schedules";
import Patient from "../models/patient";
import Appointment from "../models/appointment";
import AppointmentCharge from "../models/appointmentCharge";
import User from "../models/user";
import { Op } from "sequelize";

interface RevenueRow {
  month: number;
  revenue: number;
}

// Helper: start and end of today
const getTodayRange = () => {
  const timeZone = "Asia/Colombo";

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const todaySriLanka = formatter.format(new Date());
  // example: "2026-07-03"

  const startOfDay = new Date(`${todaySriLanka}T00:00:00.000+05:30`);

  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  return { startOfDay, endOfDay };
};

export const getMonthlyRevenue = async (
  year: number
) => {
  const [rows] = await sequelize.query(
    `
    SELECT
      MONTH(registered_date) AS month,
      COALESCE(SUM(charge_amount), 0) AS revenue
    FROM appointment_charges
    WHERE YEAR(registered_date) = :year
    GROUP BY MONTH(registered_date)
    ORDER BY MONTH(registered_date)
    `,
    {
      replacements: { year },
    }
  );

  // Month names
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  // Ensure all 12 months exist
  const revenueMap = new Map(
    (rows as any[]).map((row) => [
      row.month,
      Number(row.revenue),
    ])
  );

  return months.map((month, index) => ({
    month,
    revenue: revenueMap.get(index + 1) || 0,
  }));
};

export const getDashboardStats = async () => {
  const todaySriLanka = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const start = new Date(`${todaySriLanka}T00:00:00.000+05:30`);
  const end = new Date(`${todaySriLanka}T23:59:59.999+05:30`);

  const [
    totalPatients,
    appointmentRows,
    todayPayments,
    totalUsers,
  ] = await Promise.all([
    Patient.count(),

    Appointment.findAll({
      where: {
        appointment_date: todaySriLanka,
      },
      attributes: ["appointment_status", "appointment_attributes"],
      raw: true,
    }),

    AppointmentCharge.sum("charge_amount", {
      where: {
        registered_date: {
          [Op.between]: [start, end],
        },
      },
    }),

    User.count(),
  ]);

  let todayPatientCount = 0;

  for (const row of appointmentRows as any[]) {
    const status = row.appointment_status;
    const attribute = row.appointment_attributes;

    if (status === "unattend" && attribute === "new") {
      todayPatientCount += 1;
    }

    if (status === "attend" && (attribute === "new" || attribute === "old")) {
      todayPatientCount += 1;
    }

    if (status === "finish" && attribute === "old") {
      todayPatientCount += 1;
    }
  }

  return {
    totalPatients: Number(totalPatients || 0),
    todayAppointments: todayPatientCount,
    todayPayments: Number(todayPayments || 0),
    totalUsers: Number(totalUsers || 0),
  };
};

// ==============================
// CALENDAR
// ==============================

export const getCalendarSchedules = async () => {
  const schedules = await Schedule.findAll({
    raw: true,
    order: [["schedule_date", "ASC"]],
  });
  return schedules;
};

// ==============================
// TODAY NOTIFICATIONS
// ==============================

export const getTodayNotifications = async () => {
  const { startOfDay, endOfDay } = getTodayRange();

  return await Schedule.findAll({
    where: {
      schedule_date: {
        [Op.gte]: startOfDay,
        [Op.lt]: endOfDay,
      },
    },
    order: [["schedule_date", "ASC"]],
  });
};

// ==============================
// CREATE SCHEDULE (FIXED)
// ==============================

export const createCalendarSchedule = async (
  title: string,
  schedule_date: Date,
  status: "available" | "limited"| "busy",
) => {
  const schedule = await Schedule.create({
    title,
    schedule_date,
    status,
  });
 
  return schedule;
};

// ==============================
// DELETE SCHEDULE
// ==============================

export const deleteCalendarSchedule = async (id: number) => {
  const schedule = await Schedule.findByPk(id);

  if (!schedule) {
    throw new Error("Schedule not found");
  }

  await schedule.destroy();

  return true;
};