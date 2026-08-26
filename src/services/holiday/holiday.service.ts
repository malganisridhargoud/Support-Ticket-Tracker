import prisma from "../../db/client.js";
import { duplicateHoliday, holidayNotFound } from "../../errors/app-error.js";

export async function getHolidays() {
  return prisma.holiday.findMany({ orderBy: { date: "asc" } });
}

export async function getHolidayDates(): Promise<Date[]> {
  const holidays = await prisma.holiday.findMany({ select: { date: true } });
  return holidays.map((h) => h.date);
}

export async function addHoliday(date: string, name: string) {
  const dateObj = new Date(date + "T00:00:00.000Z");

  const existing = await prisma.holiday.findUnique({ where: { date: dateObj } });
  if (existing) throw duplicateHoliday(date);

  return prisma.holiday.create({
    data: {
      date: dateObj,
      name,
    },
  });
}

export async function removeHoliday(id: string): Promise<boolean> {
  const existing = await prisma.holiday.findUnique({ where: { id } });
  if (!existing) throw holidayNotFound(id);

  await prisma.holiday.delete({ where: { id } });
  return true;
}
