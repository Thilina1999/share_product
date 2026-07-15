import { NextFunction, Request, Response } from "express";
import { deleteAppointmentChargesByDate } from "../service/appointmentService";

export const deleteAppointmentChargesByDateController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { registration_number, date } = req.body;

    if (!registration_number) {
      return res.status(400).json({
        success: false,
        message: "Registration number is required",
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required",
      });
    }

    const result = await deleteAppointmentChargesByDate(
      registration_number,
      date,
    );

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: `No appointment charges found for this patient on ${result.date}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `${result.deletedCount} appointment charge record(s) deleted successfully`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};