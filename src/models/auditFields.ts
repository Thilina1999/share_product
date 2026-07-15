// src/models/auditFields.ts
import { DataTypes } from "sequelize";

export const auditFields = {
  created_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },

  updated_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },
};
