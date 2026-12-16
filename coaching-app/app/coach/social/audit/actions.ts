"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { aiConfigured, AiError } from "@/lib/ai";
import { auditStats, mergePosts } from "@/lib/content-audit";
import { writeAudit } from "@/lib/content-ai";
import { finishAudit, isRunning, latestAudits, startAudit } from "@/lib/content-audits";
import { todayIn } from "@/lib/dates";
import { postSnapshots } from "@/lib/social";

/** Starts a new audit. The AI work (about 1 to 2 minutes) runs after the response; the page refreshes itself until it's done. */
export async function runAuditAction(): Promise<{ ok: boolean; message?: string }> {
  await requireCoach("/coach/social/audit");
  if (!aiConfigured()) return { ok: false, message: "The Claude API key isn't set up in Vercel (ANTHROPIC_API_KEY)." };
  const [last] = await latestAudits(1);
  if (isRunning(last)) return { ok: true };
  // One every 5 minutes is plenty; each run costs a few cents.
  if (last && Date.now() - Date.parse(last.created_at) < 5 * 60 * 1000 && last.status === "done") return { ok: false, message: "You just ran one. Give it 5 minutes before running another." };
  const stats = auditStats(mergePosts(await postSnapshots()), new Date());
  if (stats.posts.length < 5) return { ok: false, message: "There aren't enough saved posts to audit yet (need at least 5 that are a day old)." };
  const id = await startAudit(stats.posts.length);
  after(async () => {
    try {
      await finishAudit(id, { result: await writeAudit(stats, todayIn()) });
    } catch (err) {
      console.error("Content audit failed", err);
      await finishAudit(id, { error: err instanceof AiError ? err.message : "Something went wrong writing the audit. Try again." }).catch(() => undefined);
    }
  });
  revalidatePath("/coach/social/audit");
  return { ok: true };
}
