"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/language";
import { Mail, MessageCircle, Phone } from "lucide-react";
import {
  formatRentalPrice,
  rentalPlans,
  type RentalPlanId,
} from "@/data/rental-pricing";
import { fleet } from "@/data/fleet";
import { pickupLocations } from "@/data/rental-content";

const statuses = ["new", "contacted", "confirmed", "cancelled"] as const;
type Status = (typeof statuses)[number];
type Rental = {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicleId: string;
  rentalPlan?: RentalPlanId;
  startDate: string;
  endDate: string;
  pickup: string;
  address?: string;
  note: string;
  locale: string;
  status: Status;
  createdAt: string;
};
type Auth = "checking" | "guest" | "authenticated";
type ErrorKey = "login" | "session" | "setup" | "expired" | "logout" | null;
// Matches the LIMIT in RentalStore.listRentals.
const LIST_LIMIT = 200;
// Vehicles and cities that older requests may still reference.
const formerVehicles: Record<string, { vi: string; en: string }> = {
  ivory: { vi: "Evo Lite trắng ngà", en: "Evo Lite ivory" },
  graphite: { vi: "Evo Lite xám than chì", en: "Evo Lite graphite" },
  blue: { vi: "Evo Lite xanh năng động", en: "Evo Lite blue" },
};
const formerPickups: Record<string, { vi: string; en: string }> = {
  hanoi: { vi: "Hà Nội", en: "Hanoi" },
  danang: { vi: "Đà Nẵng", en: "Da Nang" },
};
function vehicleInfo(
  id: string,
): { vi: string; en: string; hex?: string } | undefined {
  const item = fleet.find((vehicle) => vehicle.id === id);
  return item
    ? {
        vi: `${item.name} ${item.colorVi.toLowerCase()}`,
        en: `${item.name} ${item.colorEn.toLowerCase()}`,
        hex: item.hex,
      }
    : formerVehicles[id];
}
/** Local Vietnamese numbers (0…) need the country code for wa.me. */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  return digits.startsWith("0") ? `84${digits.slice(1)}` : digits;
}
function formatDay(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}
function formatSubmitted(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
}
export function RentalAdmin() {
  const { t, locale } = useLanguage();
  function pickupLabel(id: string) {
    const place =
      pickupLocations.find((item) => item.id === id) ?? formerPickups[id];
    return place ? t(place.vi, place.en) : id;
  }
  const [auth, setAuth] = useState<Auth>("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey>(null);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveResult, setSaveResult] = useState<{
    id: string;
    ok: boolean;
    name: string;
    from: Status;
    to: Status;
  } | null>(null);
  const generation = useRef(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Status | "">("");
  const [showPassword, setShowPassword] = useState(false);
  const [applied, setApplied] = useState({ query: "", revision: 0 });
  const visible = rentals.filter((item) => !filter || item.status === filter);
  function reload(nextQuery: string) {
    setApplied((current) => ({
      query: nextQuery,
      revision: current.revision + 1,
    }));
  }
  function clearPrivateData() {
    generation.current += 1;
    setRentals([]);
    setSaveResult(null);
    setSavingId(null);
    setPassword("");
    setQuery("");
    setFilter("");
    setApplied({ query: "", revision: 0 });
    setLoading(false);
    setListError(false);
    setAuth("guest");
  }
  function expireSession() {
    clearPrivateData();
    setError("expired");
  }
  async function logout() {
    clearPrivateData();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!res.ok && res.status !== 401) setError("logout");
    } catch {
      setError("logout");
    } finally {
      setBusy(false);
    }
  }
  async function saveStatus(rental: Rental, status: Status) {
    const change = {
      id: rental.id,
      name: rental.name,
      from: rental.status,
      to: status,
    };
    const currentGeneration = generation.current;
    setSavingId(rental.id);
    setSaveResult(null);
    try {
      const res = await fetch(
        `/api/admin/rentals/${encodeURIComponent(rental.id)}`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      if (currentGeneration !== generation.current) return;
      if (res.status === 401) {
        expireSession();
        return;
      }
      if (res.status === 503) {
        clearPrivateData();
        setError("setup");
        return;
      }
      if (!res.ok) throw new Error("save");
      setRentals((items) =>
        items.map((item) =>
          item.id === rental.id ? { ...item, status } : item,
        ),
      );
      setSaveResult({ ...change, ok: true });
    } catch {
      if (currentGeneration === generation.current)
        setSaveResult({ ...change, ok: false });
    } finally {
      if (currentGeneration === generation.current) setSavingId(null);
    }
  }
  const statusLabel = (status: Status) =>
    ({
      new: t("Mới", "New"),
      contacted: t("Đã liên hệ", "Contacted"),
      confirmed: t("Đã xác nhận", "Confirmed"),
      cancelled: t("Đã hủy", "Cancelled"),
    })[status];
  useEffect(() => {
    if (auth !== "authenticated") return;
    let active = true;
    const currentGeneration = generation.current;
    const isCurrent = () => active && currentGeneration === generation.current;
    setLoading(true);
    setListError(false);
    setRentals([]);
    setSaveResult(null);
    // Status tabs filter locally so every tab can show its count.
    const params = new URLSearchParams({ q: applied.query, status: "" });
    void fetch(`/api/admin/rentals?${params}`, { credentials: "same-origin" })
      .then(async (res) => {
        if (!isCurrent()) return;
        if (res.status === 401) {
          expireSession();
          return;
        }
        if (res.status === 503) {
          clearPrivateData();
          setError("setup");
          return;
        }
        if (!res.ok) throw new Error("list");
        const data = await res.json();
        if (!Array.isArray(data.rentals)) throw new Error("list");
        if (isCurrent()) setRentals(data.rentals);
      })
      .catch(() => {
        if (isCurrent()) setListError(true);
      })
      .finally(() => {
        if (isCurrent()) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auth, applied]);
  useEffect(() => {
    let active = true;
    void fetch("/api/admin/session", { credentials: "same-origin" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 503) {
          setAuth("guest");
          setError("setup");
          return;
        }
        if (res.status === 401) {
          setAuth("guest");
          return;
        }
        if (!res.ok) throw new Error("session");
        const data = await res.json();
        if (active) setAuth(data.authenticated ? "authenticated" : "guest");
      })
      .catch(() => {
        if (active) {
          setAuth("guest");
          setError("session");
        }
      });
    return () => {
      active = false;
    };
  }, []);
  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const submitted = password;
    setPassword("");
    setShowPassword(false);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: submitted }),
      });
      if (res.status === 503) {
        setError("setup");
        return;
      }
      if (!res.ok) {
        setError("login");
        return;
      }
      setAuth("authenticated");
    } catch {
      setError("login");
    } finally {
      setBusy(false);
    }
  }
  const errorMessage =
    error === "setup"
      ? t(
          "Chưa cấu hình quản trị. Chạy npm run admin:setup trên máy chủ để thiết lập mật khẩu.",
          "Administration is not configured. Run npm run admin:setup on the server to set a password.",
        )
      : error === "expired"
        ? t(
            "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
            "Your session has expired. Please sign in again.",
          )
        : error === "logout"
          ? t(
              "Đã xóa dữ liệu khỏi màn hình nhưng chưa xác nhận đăng xuất trên máy chủ. Vui lòng thử đăng xuất lại.",
              "Customer data is cleared, but server sign-out could not be confirmed. Please retry sign out.",
            )
          : error === "session"
            ? t(
                "Không thể kiểm tra phiên đăng nhập. Vui lòng thử đăng nhập lại.",
                "Unable to check your session. Please sign in again.",
              )
            : t(
                "Không thể đăng nhập. Kiểm tra mật khẩu và thử lại.",
                "Unable to sign in. Check your password and try again.",
              );
  return (
    <section className="adm" aria-labelledby="admin-title">
      <h1 id="admin-title">
        {t("Đơn thuê xe", "Rental requests")}
      </h1>
      {auth === "checking" ? (
        <p role="status">
          {t("Đang kiểm tra phiên đăng nhập…", "Checking your session…")}
        </p>
      ) : auth === "guest" ? (
        <form onSubmit={login} className="admin-card adm-login">
          <h2>{t("Đăng nhập quản trị", "Admin sign in")}</h2>
          {error && (
            <p role="alert" className="error">
              {errorMessage}
            </p>
          )}
          {error === "logout" && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => void logout()}
            >
              {t("Thử đăng xuất lại", "Retry sign out")}
            </button>
          )}
          <label className="field">
            {t("Mật khẩu quản trị", "Admin password")}
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
            />
          </label>
          <label className="adm-show-password">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            {t("Hiện mật khẩu", "Show password")}
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy
              ? t("Đang đăng nhập…", "Signing in…")
              : t("Đăng nhập", "Sign in")}
          </button>
        </form>
      ) : (
        <>
          <div className="adm-bar">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                reload(query.trim());
              }}
            >
              <label htmlFor="adm-search">
                {t("Tìm khách hàng", "Find a customer")}
              </label>
              <div className="adm-search-row">
                <input
                  id="adm-search"
                  type="search"
                  maxLength={200}
                  placeholder={t(
                    "Tên, số điện thoại hoặc email",
                    "Name, phone or email",
                  )}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={loading || savingId !== null}
                >
                  {t("Tìm", "Search")}
                </button>
              </div>
            </form>
            <div className="adm-bar-actions">
              <button
                className="btn btn-outline"
                disabled={loading || savingId !== null}
                onClick={() => reload(applied.query)}
              >
                {t("Tải đơn mới", "Refresh")}
              </button>
              <button className="btn btn-outline" onClick={() => void logout()}>
                {t("Đăng xuất", "Sign out")}
              </button>
            </div>
          </div>
          {applied.query && (
            <p className="adm-applied">
              {t(
                `Kết quả tìm “${applied.query}”`,
                `Results for “${applied.query}”`,
              )}
              <button
                disabled={loading || savingId !== null}
                onClick={() => {
                  setQuery("");
                  reload("");
                }}
              >
                {t("Xem lại tất cả đơn", "Show all requests")}
              </button>
            </p>
          )}
          <div
            className="adm-tabs"
            role="group"
            aria-label={t("Lọc theo trạng thái", "Filter by status")}
          >
            {(["", ...statuses] as const).map((status) => (
              <button
                key={status || "all"}
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
              >
                {status ? statusLabel(status) : t("Tất cả", "All")}{" "}
                <b>
                  {status
                    ? rentals.filter((item) => item.status === status).length
                    : rentals.length}
                </b>
              </button>
            ))}
          </div>
          {rentals.length >= LIST_LIMIT && (
            <p className="notice">
              {t(
                `Đang hiện ${LIST_LIMIT} đơn mới nhất. Dùng ô tìm kiếm để xem đơn cũ hơn.`,
                `Showing the latest ${LIST_LIMIT} requests. Use search to find older ones.`,
              )}
            </p>
          )}
          <div className="adm-message" aria-live="polite">
            {saveResult?.ok && (
              <p role="status">
                {t(
                  `Đã chuyển đơn của ${saveResult.name} sang “${statusLabel(saveResult.to)}”.`,
                  `${saveResult.name}’s request is now “${statusLabel(saveResult.to)}”.`,
                )}
                <button
                  disabled={savingId !== null}
                  onClick={() => {
                    const item = rentals.find((r) => r.id === saveResult.id);
                    if (item) void saveStatus(item, saveResult.from);
                  }}
                >
                  {t("Hoàn tác", "Undo")}
                </button>
              </p>
            )}
          </div>
          {loading && (
            <p role="status">{t("Đang tải đơn thuê…", "Loading requests…")}</p>
          )}
          {listError && (
            <div className="error">
              <p role="alert">
                {t(
                  "Không thể tải đơn thuê. Vui lòng thử lại.",
                  "Unable to load requests. Please try again.",
                )}
              </p>
              <button
                className="btn btn-outline"
                onClick={() => reload(applied.query)}
              >
                {t("Thử lại", "Retry")}
              </button>
            </div>
          )}
          {!loading && !listError && visible.length === 0 && (
            <p className="empty-state">
              {applied.query
                ? t(
                    "Không tìm thấy đơn phù hợp.",
                    "No matching requests found.",
                  )
                : filter
                  ? t(
                      "Không có đơn nào ở trạng thái này.",
                      "No requests with this status.",
                    )
                  : t(
                      "Chưa có đơn thuê nào. Đơn khách gửi trên trang web sẽ hiện ở đây.",
                      "No requests yet. Enquiries sent from the website will appear here.",
                    )}
            </p>
          )}
          <div className="adm-list">
            {visible.map((rental) => {
              const vehicle = vehicleInfo(rental.vehicleId);
              const plan = rentalPlans.find((p) => p.id === rental.rentalPlan);
              const whatsapp = whatsappNumber(rental.phone);
              return (
                <article
                  className="adm-order"
                  data-status={rental.status}
                  key={rental.id}
                >
                  <header>
                    <h2>{rental.name}</h2>
                    <p>
                      {t("Gửi lúc", "Sent")} {formatSubmitted(rental.createdAt)}
                    </p>
                  </header>
                  <dl className="adm-facts">
                    <div>
                      <dt>{t("Xe", "Scooter")}</dt>
                      <dd>
                        {vehicle?.hex && (
                          <i
                            aria-hidden="true"
                            style={{ background: vehicle.hex }}
                          />
                        )}
                        {vehicle ? t(vehicle.vi, vehicle.en) : rental.vehicleId}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("Ngày thuê", "Rental dates")}</dt>
                      <dd>
                        {formatDay(rental.startDate)} –{" "}
                        {formatDay(rental.endDate)}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("Gói thuê", "Rental plan")}</dt>
                      <dd>
                        <span>
                          {plan
                            ? t(plan.vi, plan.en)
                            : t("Chưa cung cấp", "Not provided")}
                        </span>
                        {plan && (
                          <small>{formatRentalPrice(plan.price, locale)}</small>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("Nhận xe tại", "Pickup")}</dt>
                      <dd>
                        {rental.address && <span>{rental.address}, </span>}
                        {pickupLabel(rental.pickup)}
                      </dd>
                    </div>
                  </dl>
                  {rental.note && (
                    <div className="adm-note">
                      <strong>{t("Khách ghi chú", "Customer note")}</strong>
                      <p>{rental.note}</p>
                    </div>
                  )}
                  <div className="adm-contact">
                    <a
                      className="btn btn-primary"
                      href={`tel:${rental.phone.replace(/[^\d+]/g, "")}`}
                    >
                      <Phone size={17} aria-hidden="true" />
                      <span className="sr-only">{t("Gọi", "Call")} </span>
                      <span>{rental.phone}</span>
                    </a>
                    {whatsapp && (
                      <a
                        className="btn btn-outline"
                        href={`https://wa.me/${whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle size={17} aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                    {rental.email && (
                      <a
                        className="btn btn-outline"
                        href={`mailto:${rental.email}`}
                      >
                        <Mail size={17} aria-hidden="true" />
                        <span>{rental.email}</span>
                      </a>
                    )}
                    <span>
                      {rental.locale === "vi"
                        ? t("Khách dùng tiếng Việt", "Speaks Vietnamese")
                        : t("Khách dùng tiếng Anh", "Speaks English")}
                    </span>
                  </div>
                  <div
                    className="adm-status"
                    role="group"
                    aria-label={t(
                      `Trạng thái đơn của ${rental.name}`,
                      `Status for ${rental.name}`,
                    )}
                    aria-busy={savingId === rental.id}
                  >
                    {statuses.map((status) => (
                      <button
                        key={status}
                        data-status={status}
                        aria-pressed={rental.status === status}
                        disabled={savingId !== null}
                        onClick={() => {
                          if (status !== rental.status)
                            void saveStatus(rental, status);
                        }}
                      >
                        {statusLabel(status)}
                      </button>
                    ))}
                  </div>
                  {saveResult?.id === rental.id && !saveResult.ok && (
                    <p role="alert" className="error">
                      {t(
                        "Chưa đổi được trạng thái. Vui lòng bấm lại.",
                        "The status was not changed. Please try again.",
                      )}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
