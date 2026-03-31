import { format, isToday, isYesterday } from 'date-fns';

export const formatMessageTime = (date: string | Date): string => {
  const d = new Date(date);
  if (isToday(d))
    return format(d, 'HH:mm');
  if (isYesterday(d))
    return 'Gestern';
  return format(d, 'dd.MM.yyyy');
};

