import { TSeriesSlot } from './types';

export const toUtcSeriesDate = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString();

export const normalizeSeriesSlots = (slots: TSeriesSlot[]): TSeriesSlot[] => {
  const uniqueSlots = new Map(slots.map((slot) => [`${slot.weekday}:${slot.time}`, slot]));

  return Array.from(uniqueSlots.values());
};
