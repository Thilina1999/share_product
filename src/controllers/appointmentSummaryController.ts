import { Request, Response } from "express";
import * as appointmentService from "../service/appointmentService";

export const getTodayAppointmentSummary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const result = await appointmentService.getTodaySummary();

    res.status(200).json({
      data: result,
    });
  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      message: error?.message || "Failed to fetch appointment summary",
    });
  }
};