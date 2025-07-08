import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatAmount(amount: number | string): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  return numAmount.toLocaleString('en-US', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
}

export function parseDecimalAmount(amount: string): number {
  // Use Number() instead of parseFloat() for better precision
  const parsed = Number(amount);
  // Round to 2 decimal places to avoid floating point precision issues
  return Math.round(parsed * 100) / 100;
}
