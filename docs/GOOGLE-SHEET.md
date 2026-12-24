# Lưu đơn thuê vào Google Sheet (Cloudflare Pages)

Trên Cloudflare Pages, Google Sheet là nơi duy nhất lưu đơn. Chưa cài thì khách sẽ thấy báo chưa lưu được đơn và nút gửi qua WhatsApp.

## 1. Tạo script trong Google Sheet

Mở Sheet nhận đơn, chọn **Tiện ích mở rộng → Apps Script**, dán đoạn sau rồi lưu:

```js
const COLUMNS = ["submittedAt", "refId", "name", "phone", "email", "vehicle",
  "plan", "startDate", "endDate", "pickup", "note"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const data = JSON.parse(e.postData.contents);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName("Don thue") || book.insertSheet("Don thue");
    if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
    const row = sheet.getLastRow() + 1;
    // Định dạng văn bản: giữ dấu + của số điện thoại, không chạy công thức do khách nhập.
    sheet.getRange(row, 1, 1, COLUMNS.length).setNumberFormat("@")
      .setValues([COLUMNS.map((key) => String(data[key] || ""))]);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (error) {
    return reply({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## 2. Triển khai

**Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: thực thi với tư cách **Tôi**, người có quyền truy cập **Bất kỳ ai**. Sao chép địa chỉ kết thúc bằng `/exec`. Ai có địa chỉ này đều ghi được vào Sheet, nên đừng chia sẻ hay đưa vào mã nguồn.

## 3. Thêm vào Cloudflare

Trong dự án Pages, mở **Settings → Variables and Secrets**, thêm secret tên `GOOGLE_SHEET_WEBHOOK` cho môi trường Production với giá trị là địa chỉ trên, rồi triển khai lại trang.

## 4. Kiểm tra

Gửi một đơn thử trên trang web và xem dòng mới trong Sheet. Nếu trang báo chưa lưu được, xem log của Function trong Cloudflare: dòng `Rental enquiry not saved:` ghi rõ lý do.

Nếu dùng script riêng: trả về JSON `{"ok":true}` khi đã ghi xong và `{"ok":false}` khi lỗi. Trang HTML luôn bị coi là lỗi.
