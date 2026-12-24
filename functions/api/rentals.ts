// Cloudflare Pages Function: handles /api/rentals
// When deployed on Cloudflare Pages, this function receives customer submissions,
// and saves them to Google Sheets through GOOGLE_SHEET_WEBHOOK (docs/GOOGLE-SHEET.md).
// The sheet is the only storage here, so 201 is returned only once it accepted the row.

import { rentalEndDate, rentalToday } from "../../src/lib/rental-dates";

interface Env {
  GOOGLE_SHEET_WEBHOOK?: string;
}

type PagesFunction<T = Env> = (context: {
  request: Request;
  env: T;
  params: Record<string, string>;
  data: Record<string, unknown>;
  next: () => Promise<Response>;
}) => Promise<Response>;

const planLabels: Record<string, string> = {
  day: "3 ngày (400.000 ₫)",
  week: "1 tuần (700.000 ₫)",
  month: "1 tháng (2.200.000 ₫)",
  quarter: "3 tháng (5.700.000 ₫)",
  "half-year": "6 tháng (10.000.000 ₫)",
  year: "1 năm (16.000.000 ₫)",
};

const pickupLabels: Record<string, string> = {
  hcm: "Vinhomes Grand Park (TP. Thủ Đức, TP. HCM)",
  hanoi: "Hà Nội",
  danang: "Đà Nẵng",
};

const vehicleLabels: Record<string, string> = {
  pink: "Evo Grand Lite · Hồng phấn",
  white: "Evo Grand Lite · Trắng ngọc",
  ivory: "Evo Lite · Trắng ngà",
  graphite: "Evo Lite · Xám than chì",
  blue: "Evo Lite · Xanh năng động",
};

/**
 * Apps Script answers 200 even when the script throws or asks for sign-in, but
 * those answers are HTML pages. A script may also report its own failure as JSON.
 */
async function sheetAccepted(response: Response): Promise<boolean> {
  if (!response.ok) return false;
  const body = (await response.text()).trim();
  if (
    response.headers.get("content-type")?.includes("text/html") ||
    body.startsWith("<")
  )
    return false;
  try {
    const result = JSON.parse(body);
    if (!result || typeof result !== "object") return result !== false;
    const outcome = String(result.status ?? result.result ?? "").toLowerCase();
    return (
      result.ok !== false &&
      result.success !== false &&
      !result.error &&
      !["error", "fail", "failed"].includes(outcome)
    );
  } catch {
    return true; // Plain-text acknowledgement such as "Success".
  }
}

function notSaved(reason: string) {
  // Never log the enquiry itself or the webhook URL.
  console.error("Rental enquiry not saved:", reason);
  return Response.json(
    {
      error: "Chưa lưu được yêu cầu. Vui lòng thử lại.",
      code: "NOT_SAVED",
    },
    { status: 503 },
  );
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const raw = (await context.request.json()) as Record<string, unknown>;

    const name = String(raw.name || "").trim();
    const phone = String(raw.phone || "").trim();
    const email = String(raw.email || "").trim();
    const vehicleId = String(raw.vehicleId || "");
    const rentalPlan = String(raw.rentalPlan || "");
    const pickup = String(raw.pickup || "");
    const startDate = String(raw.startDate || "");
    // Always derived from the plan; a submitted return date is ignored.
    const endDate = rentalEndDate(rentalPlan, startDate);
    const address = String(raw.address || "").trim().slice(0, 200);
    const note = String(raw.note || "").trim();
    const honeypot = String(raw.website || "");

    // Ignore honeypot spam
    if (honeypot) {
      return Response.json({ error: "Spam detected." }, { status: 400 });
    }

    if (!name || !phone || !endDate || startDate < rentalToday()) {
      return Response.json(
        { error: "Vui lòng kiểm tra lại thông tin và ngày nhận xe." },
        { status: 400 },
      );
    }

    const refId =
      "REQ-" + Math.random().toString(36).substring(2, 8).toUpperCase();
    const planText = planLabels[rentalPlan] || rentalPlan;
    // Kept in the pickup column so existing sheet scripts need no change.
    const pickupText = [address, pickupLabels[pickup] || pickup]
      .filter(Boolean)
      .join(", ");
    const vehicleText = vehicleLabels[vehicleId] || vehicleId;

    if (!context.env.GOOGLE_SHEET_WEBHOOK)
      return notSaved("GOOGLE_SHEET_WEBHOOK is not configured");
    try {
      const response = await fetch(context.env.GOOGLE_SHEET_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refId,
          name,
          phone,
          email,
          vehicle: vehicleText,
          plan: planText,
          pickup: pickupText,
          startDate,
          endDate,
          note,
          submittedAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!(await sheetAccepted(response)))
        return notSaved(`the webhook rejected it (HTTP ${response.status})`);
    } catch (err) {
      return notSaved(
        `the webhook could not be reached (${err instanceof Error ? err.name : "unknown"})`,
      );
    }

    return Response.json({ id: refId, status: "new" }, { status: 201 });
  } catch (err) {
    console.error("Request error:", err);
    return Response.json(
      { error: "Không thể xử lý yêu cầu. Vui lòng thử lại sau." },
      { status: 500 },
    );
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
};
