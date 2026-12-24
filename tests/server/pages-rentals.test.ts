// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onRequestPost } from "../../functions/api/rentals";

const enquiry = {
  name: "Test Customer",
  phone: "+84000111222",
  email: "customer@example.test",
  vehicleId: "white",
  rentalPlan: "day",
  pickup: "hcm",
  address: "Building S1.02",
  startDate: "2027-02-10",
  endDate: "2027-02-12",
};
const webhook = "https://sheet.example.test/exec";
const transport = vi.fn<typeof fetch>();
const submit = (body: unknown = enquiry, url: string | undefined = webhook) =>
  onRequestPost({
    request: new Request("https://site.example.test/api/rentals", {
      method: "POST",
      body: JSON.stringify(body),
    }),
    env: { GOOGLE_SHEET_WEBHOOK: url },
    params: {},
    data: {},
    next: async () => new Response(),
  });
const log = vi.spyOn(console, "error").mockImplementation(() => {});
beforeEach(() => {
  transport.mockReset();
  log.mockClear();
  vi.stubGlobal("fetch", transport);
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  ["JSON", Response.json({ ok: true })],
  ["plain text", new Response("Success")],
])("confirms the enquiry once the sheet accepts it with %s", async (_, reply) => {
  transport.mockResolvedValueOnce(reply);
  const response = await submit();
  expect(response.status).toBe(201);
  const result = await response.json();
  expect(result.status).toBe("new");
  expect(JSON.parse(String(transport.mock.calls[0][1]?.body))).toMatchObject({
    refId: result.id,
    name: enquiry.name,
    phone: enquiry.phone,
    pickup: expect.stringContaining("Building S1.02, Vinhomes Grand Park"),
    endDate: "2027-02-13", // From the 3-day plan, not the submitted date.
  });
});

it("does not claim success when no webhook is configured", async () => {
  const response = await submit(enquiry, "");
  expect(response.status).toBe(503);
  expect(await response.json()).not.toHaveProperty("id");
  expect(transport).not.toHaveBeenCalled();
});

it.each([
  ["an HTTP error", new Response("no", { status: 500 })],
  [
    "an Apps Script error page",
    new Response("<!DOCTYPE html><p>Error", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }),
  ],
  ["ok:false", Response.json({ ok: false })],
  ["result:error", Response.json({ result: "error" })],
])("does not claim success after %s", async (_, reply) => {
  transport.mockResolvedValueOnce(reply);
  const response = await submit();
  expect(response.status).toBe(503);
  expect(await response.json()).not.toHaveProperty("id");
});

it("does not claim success when the sheet is unreachable, and logs no customer data", async () => {
  transport.mockRejectedValueOnce(new Error(`${webhook} ${enquiry.phone}`));
  expect((await submit()).status).toBe(503);
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain("not saved");
  expect(logged).not.toContain(enquiry.phone);
  expect(logged).not.toContain(webhook);
});

it.each([{ startDate: "2020-01-01" }, { rentalPlan: "unknown" }])(
  "rejects %o before writing to the sheet",
  async (override) => {
    expect((await submit({ ...enquiry, ...override })).status).toBe(400);
    expect(transport).not.toHaveBeenCalled();
  },
);
