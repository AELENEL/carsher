import { randomInt } from 'crypto';

export async function sendOtp(phone: string, code: string): Promise<void> {
  const message = `CarsshareKg: ваш код ${code}. Действует 5 минут.`;

  const response = await fetch('https://smstc.ru/send/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      user: process.env.NIKITA_LOGIN!,
      pwd: process.env.NIKITA_PASSWORD!,
      sadr: process.env.NIKITA_SENDER!,
      dadr: phone,
      text: message,
    }),
  });

  if (!response.ok) {
    throw new Error(`SMS send failed: ${response.status}`);
  }
}

export function generateOtpCode(): string {
  return randomInt(100000, 1000000).toString();
}
