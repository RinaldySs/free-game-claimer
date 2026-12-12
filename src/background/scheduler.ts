import { ALARM_NAME } from '../shared/constants';
import type { CheckIntervalMinutes } from '../types';

export async function syncCheckAlarm(intervalMinutes: CheckIntervalMinutes): Promise<void> {
  await chrome.alarms.clear(ALARM_NAME);

  if (intervalMinutes > 0) {
    await chrome.alarms.create(ALARM_NAME, {
      periodInMinutes: intervalMinutes,
      delayInMinutes: intervalMinutes,
    });
  }
}
