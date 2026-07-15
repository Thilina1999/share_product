// src/controllers/smsTemplateController.ts
import { Request, Response } from "express";
import * as smsTemplateService from "../service/smsTemplateService";
import { AuthRequest } from "../middleware/authenticationMiddleware";

const normalizeLanguage = (value: string) =>
  String(value || "")
    .trim()
    .toLowerCase();

const getSingleParam = (value: string | string[] | undefined) => {
  if (Array.isArray(value)) {
    return value[0] || "";
  }

  return String(value || "").trim();
};

const getCurrentUserId = (req: AuthRequest): number | null => {
  const userId = Number(req.user?.id);

  if (!Number.isFinite(userId) || userId <= 0) {
    return null;
  }

  return userId;
};

const validateTemplatePayload = (body: any, isUpdate = false) => {
  const template_key = String(body?.template_key || "").trim();
  const language = normalizeLanguage(body?.language);
  const name = String(body?.name || "").trim();
  const bodyText = String(body?.body || "").trim();

  if (!isUpdate) {
    if (!template_key || !language || !name || !bodyText) {
      return "template_key, language, name and body are required";
    }
  }

  if (language && !["en", "si"].includes(language)) {
    return "language must be either 'en' or 'si'";
  }

  return null;
};

export const getSmsTemplates = async (req: Request, res: Response) => {
  try {
    const includeInactive =
      String(req.query.include_inactive || "").trim() === "true";

    const data = includeInactive
      ? await smsTemplateService.getAllSmsTemplates()
      : await smsTemplateService.getActiveSmsTemplates();

    return res.json({ data });
  } catch (error: any) {
    return res.status(500).json({
      message: error?.message || "Failed to load SMS templates",
    });
  }
};

export const createSmsTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const validationError = validateTemplatePayload(req.body);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const payload = {
      template_key: String(req.body.template_key).trim(),
      language: normalizeLanguage(req.body.language) as "en" | "si",
      name: String(req.body.name).trim(),
      body: String(req.body.body).trim(),
      is_active:
        typeof req.body.is_active === "boolean" ? req.body.is_active : true,
      current_user_id,
    };

    const duplicate = await smsTemplateService.findSmsTemplateDuplicate(
      payload.template_key,
      payload.language,
    );

    if (duplicate) {
      return res.status(409).json({
        message: "Template already exists for this template_key and language",
      });
    }

    const data = await smsTemplateService.createSmsTemplateRecord(payload);

    return res.status(201).json({
      message: "SMS template created successfully",
      data,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error?.message || "Failed to create SMS template",
    });
  }
};

export const updateSmsTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const current_user_id = getCurrentUserId(req);

    if (!current_user_id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const id = getSingleParam(req.params.id);

    if (!id) {
      return res.status(400).json({
        message: "Template id is required",
      });
    }

    const validationError = validateTemplatePayload(req.body, true);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const existing = await smsTemplateService.getSmsTemplateById(id);

    if (!existing) {
      return res.status(404).json({
        message: "SMS template not found",
      });
    }

    const nextTemplateKey = req.body.template_key
      ? String(req.body.template_key).trim()
      : existing.template_key;

    const nextLanguage = req.body.language
      ? (normalizeLanguage(req.body.language) as "en" | "si")
      : (existing.language as "en" | "si");

    const duplicate = await smsTemplateService.findSmsTemplateDuplicate(
      nextTemplateKey,
      nextLanguage,
    );

    if (duplicate && String((duplicate as any).id) !== String(id)) {
      return res.status(409).json({
        message: "Template already exists for this template_key and language",
      });
    }

    const data = await smsTemplateService.updateSmsTemplateRecord(id, {
      ...(req.body.template_key !== undefined
        ? { template_key: String(req.body.template_key).trim() }
        : {}),
      ...(req.body.language !== undefined
        ? { language: normalizeLanguage(req.body.language) as "en" | "si" }
        : {}),
      ...(req.body.name !== undefined
        ? { name: String(req.body.name).trim() }
        : {}),
      ...(req.body.body !== undefined
        ? { body: String(req.body.body).trim() }
        : {}),
      ...(typeof req.body.is_active === "boolean"
        ? { is_active: req.body.is_active }
        : {}),

      current_user_id,
    });

    return res.json({
      message: "SMS template updated successfully",
      data,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error?.message || "Failed to update SMS template",
    });
  }
};
