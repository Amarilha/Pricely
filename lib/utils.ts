import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export interface WorkDays {
  segunda: boolean;
  terca: boolean;
  quarta: boolean;
  quinta: boolean;
  sexta: boolean;
  sabado: boolean;
  domingo: boolean;
}

const dayOfWeekMapping: { [key: number]: keyof WorkDays } = {
  0: 'domingo',
  1: 'segunda',
  2: 'terca',
  3: 'quarta',
  4: 'quinta',
  5: 'sexta',
  6: 'sabado',
};

// Média de dias trabalhados por mês ao longo do ano: o custo-hora não muda entre fevereiro e março.
// shortcut: não desconta feriados nem férias; o "% de horas faturáveis" da calculadora cobre essa folga.
export function diasUteisMediosPorMes(workDays: WorkDays): number {
  const year = new Date().getFullYear();
  let workingDaysCount = 0;

  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
    if (workDays[dayOfWeekMapping[d.getDay()]]) {
      workingDaysCount++;
    }
  }

  return Math.round((workingDaysCount / 12) * 10) / 10;
}
