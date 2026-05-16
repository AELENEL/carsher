export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startMqttListener } = await import('./lib/mqtt');
    startMqttListener();
  }
}
