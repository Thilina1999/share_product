import { Request, Response } from "express";
import * as smsService from "../service/smsService";

const normalizeSMSPhone = (value: unknown): string => {
  const digits = String(value || "").replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.startsWith("94")) {
    return digits;
  }

  if (digits.startsWith("0")) {
    return `94${digits.slice(1)}`;
  }

  return digits;
};

export const sendBulkSMS = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({
        message: "Invalid payload. Expected non-empty array.",
      });
    }

    let success = 0;
    let failed = 0;

    const results: Array<{
      tel: string;
      status: "success" | "failed";
      message?: string;
    }> = [];

    for (const item of data) {
      const tel = normalizeSMSPhone(item?.tel);
      const message = String(item?.message || "").trim();

      if (!tel || !message) {
        failed++;
        results.push({
          tel: tel || String(item?.tel || ""),
          status: "failed",
          message: "tel and message are required",
        });
        continue;
      }

      try {
        await smsService.sendSMS(tel, message);
        await new Promise((resolve) => setTimeout(resolve, 200));

        success++;
        results.push({
          tel,
          status: "success",
        });
      } catch (error: any) {
        failed++;
        results.push({
          tel,
          status: "failed",
          message: error?.message || "Failed to send SMS",
        });
      }
    }

    return res.status(200).json({
      message: "Bulk SMS processed",
      success,
      failed,
      results,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
    });
  }
};
