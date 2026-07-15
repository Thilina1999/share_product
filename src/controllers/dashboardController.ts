// controllers/dashboardController.ts

import { Request, Response } from "express";
import {
  getMonthlyRevenue,
  getDashboardStats,
  getCalendarSchedules,
  getTodayNotifications,
  createCalendarSchedule,
  deleteCalendarSchedule,
} from "../service/dashboardService";

export const getRevenueOverview = async (
  req: Request,
  res: Response
) => {
  try {
    const year =
      Number(req.query.year) ||
      new Date().getFullYear();

    const revenue =
      await getMonthlyRevenue(year);

    return res.status(200).json(revenue);
  } catch (error) {
    console.error("Revenue Dashboard Error:", error);

    return res.status(500).json({
      message: "Failed to load revenue data",
    });
  }
};

export const getStats = async (
  req: Request,
  res: Response
) => {
  try {
    const stats = await getDashboardStats();

    return res.status(200).json(stats);
  } catch (error) {
    console.error("Dashboard Stats Error:", error);

    return res.status(500).json({
      message: "Failed to load dashboard stats",
    });
  }
};

export const getCalendar = async (
  req: Request,
  res: Response
) => {
  try {
    const schedules = await getCalendarSchedules();

    return res.status(200).json(schedules);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to load schedules",
    });
  }
};

// NEW: Get today's schedules for notifications
export const getNotifications = async (
  req: Request,
  res: Response
) => {
  try {
    const notifications =
      await getTodayNotifications();

    return res.status(200).json(notifications);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to load notifications",
    });
  }
};

export const addCalendarSchedule = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      title,
      schedule_date,
      status,
    } = req.body;
    const schedule =
      await createCalendarSchedule(
        title,
        schedule_date,
        status
      );
       
    return res.status(201).json(schedule);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to create schedule",
    });
  }
};

export const removeCalendarSchedule = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    await deleteCalendarSchedule(id);

    return res.status(200).json({
      message: "Schedule deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to delete schedule",
    });
  }
};