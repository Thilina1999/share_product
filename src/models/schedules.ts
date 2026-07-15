import { Model, Sequelize, DataTypes } from "sequelize";

export default class Schedule extends Model {
  public id!: number;
  public title!: string;
  public schedule_date!: Date;
  public registered_date!: Date;
  public status!: "available" | "limited"| "busy";
}

export const ScheduleMap = (
  sequelize: Sequelize
) => {
  Schedule.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },

      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      schedule_date: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      registered_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      status: {
        type: DataTypes.ENUM("available", "limited", "busy"),
        allowNull: false,
        defaultValue: "available",
      },
    },
    {
      sequelize,
      tableName: "schedules",
      timestamps: false,
    }
  );
};