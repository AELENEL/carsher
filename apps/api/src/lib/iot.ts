type IotCommand = 'lock' | 'unlock';

interface ConcoxCommandResult {
  success: boolean;
  message: string;
}

async function sendCommandWithRetry(
  deviceId: string,
  command: IotCommand,
  attempt = 1
): Promise<ConcoxCommandResult> {
  try {
    const response = await fetch(
      `${process.env.CONCOX_API_URL}/v1/devices/${deviceId}/command`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.CONCOX_API_KEY}`,
        },
        body: JSON.stringify({ command }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { success: true, message: 'OK' };
  } catch (err) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1000 * attempt)); // 1s, 2s backoff
      return sendCommandWithRetry(deviceId, command, attempt + 1);
    }
    return { success: false, message: (err as Error).message };
  }
}

export async function unlockCar(deviceId: string): Promise<void> {
  const result = await sendCommandWithRetry(deviceId, 'unlock');
  if (!result.success) throw new Error('IOT_COMMAND_FAILED');
}

export async function lockCar(deviceId: string): Promise<void> {
  const result = await sendCommandWithRetry(deviceId, 'lock');
  if (!result.success) throw new Error('IOT_COMMAND_FAILED');
}
