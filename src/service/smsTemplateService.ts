// src/service/smsTemplateService.ts
import SmsTemplate from "../models/smsTemplate";

export type SmsTemplatePayload = {
  template_key: string;
  language: "en" | "si";
  name: string;
  body: string;
  is_active?: boolean;
};

export type CreateSmsTemplatePayload = SmsTemplatePayload & {
  current_user_id: number;
};

export type UpdateSmsTemplatePayload = Partial<SmsTemplatePayload> & {
  current_user_id: number;
};

export const mapSmsTemplateForClient = (row: any) => ({
  id: String(row.id),
  template_key: row.template_key,
  language: row.language,
  name: row.name,
  body: row.body,
  is_active: row.is_active,
  created_at: row.created_at,
  updated_at: row.updated_at,
  created_by: row.created_by ?? null,
  updated_by: row.updated_by ?? null,
});

export const getAllSmsTemplates = async () => {
  const rows = await SmsTemplate.findAll({
    order: [
      ["template_key", "ASC"],
      ["language", "ASC"],
      ["name", "ASC"],
    ],
  });

  return rows.map(mapSmsTemplateForClient);
};

export const getActiveSmsTemplates = async () => {
  const rows = await SmsTemplate.findAll({
    where: { is_active: true },
    order: [
      ["template_key", "ASC"],
      ["language", "ASC"],
      ["name", "ASC"],
    ],
  });

  return rows.map(mapSmsTemplateForClient);
};

export const getSmsTemplateById = async (id: string | number) => {
  const row = await SmsTemplate.findByPk(id);

  return row ? mapSmsTemplateForClient(row) : null;
};

export const findSmsTemplateDuplicate = async (
  template_key: string,
  language: "en" | "si",
) => {
  return await SmsTemplate.findOne({
    where: {
      template_key,
      language,
    },
  });
};

export const createSmsTemplateRecord = async (
  payload: CreateSmsTemplatePayload,
) => {
  const row = await SmsTemplate.create({
    template_key: payload.template_key,
    language: payload.language,
    name: payload.name,
    body: payload.body,
    is_active: payload.is_active ?? true,

    created_by: payload.current_user_id,
    updated_by: payload.current_user_id,
  } as any);

  return mapSmsTemplateForClient(row);
};

export const updateSmsTemplateRecord = async (
  id: string | number,
  payload: UpdateSmsTemplatePayload,
) => {
  const row = await SmsTemplate.findByPk(id);

  if (!row) {
    return null;
  }

  await row.update({
    template_key: payload.template_key ?? row.template_key,
    language: payload.language ?? row.language,
    name: payload.name ?? row.name,
    body: payload.body ?? row.body,
    is_active:
      typeof payload.is_active === "boolean"
        ? payload.is_active
        : row.is_active,

    updated_by: payload.current_user_id,
  } as any);

  return mapSmsTemplateForClient(row);
};
