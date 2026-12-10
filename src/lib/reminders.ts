import type { Scheduler } from "./core/types";

/**
 * Demo-grade scheduler: an in-process timer. [GUESS] Good enough for `next dev` / `next start` on one machine.
 * It is lost on restart and does not survive on serverless hosts (Vercel). Later: a cron route that sends
 * due reminders from the `entries` tab.
 */
export class TimerScheduler implements Scheduler {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  at(when: Date, id: string, job: () => Promise<void>) {
    clearTimeout(this.timers.get(id));
    const delay = Math.min(Math.max(when.getTime() - Date.now(), 0), 2_147_000_000);
    this.timers.set(
      id,
      setTimeout(() => {
        this.timers.delete(id);
        job().catch((e) => console.error({ msg: "reminder job failed", error: (e as Error).message.slice(0, 200) }));
      }, delay),
    );
  }
}
