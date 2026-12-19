import { getSupabase } from "./supabase";

export const JUDGE_DEMO_PAYLOAD_PREFIX = "LIWAPASS:DEMO:";
export const JUDGE_DEMO_LOCATION_ID = "liwa-pass-demo-judge-10";
export const JUDGE_DEMO_PRODUCER_NAME = "Liwa Pass Judge Demo Producer";
export const JUDGE_DEMO_LOCATION = "Demonstration location · Al Dhafra";

const JUDGE_DEMO_QR_PATTERN = /^LIWAPASS:DEMO:[a-f0-9]{64}$/i;

export function isJudgeDemoQrPayload(payload: string): boolean {
  return JUDGE_DEMO_QR_PATTERN.test(payload.trim());
}

export async function getJudgeDemoQrPayload(): Promise<string> {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("get_judge_demo_qr_payload");
  if (error) throw error;
  if (typeof data !== "string" || !isJudgeDemoQrPayload(data)) {
    throw new Error("The server did not return a valid judge demo QR.");
  }
  return data.trim();
}

export async function getJudgeDemoScanPayload(): Promise<string> {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("get_judge_demo_scan_payload");
  if (error) throw error;
  if (typeof data !== "string" || !isJudgeDemoQrPayload(data)) {
    throw new Error("The server did not return a valid judge demo code.");
  }
  return data.trim();
}

export async function recordJudgeDemoCheckIn(qrPayload: string) {
  const payload = qrPayload.trim();
  if (!isJudgeDemoQrPayload(payload)) throw new Error("Invalid judge demo QR code.");

  const sb = await getSupabase();
  const { data, error } = await sb.rpc("record_judge_demo_check_in", { p_qr_payload: payload });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.check_in_id || typeof row.points_awarded !== "number" || typeof row.already_claimed !== "boolean") {
    throw new Error("The server did not confirm the demo check-in.");
  }
  if (row.already_claimed ? row.points_awarded !== 0 : row.points_awarded !== 10) {
    throw new Error("The server returned an unexpected demo points award.");
  }
  return {
    id: row.check_in_id as string,
    points: row.points_awarded as number,
    checkedInAt: row.checked_in_at as string,
    alreadyClaimed: row.already_claimed as boolean,
  };
}
