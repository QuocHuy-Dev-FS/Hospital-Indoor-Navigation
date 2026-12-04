---
name: hospital-nav-workflow
description: Quy trình làm việc trong Claude Code (lập kế hoạch → duyệt → thực thi) và mẫu prompt thực thi chuẩn cho dự án Hospital Indoor Navigation – Bệnh viện Quân y 7A. Bám docs/WORKFLOW.md và CLAUDE.md.
---

# Skill: hospital-nav-workflow

> Từ 2026-12-04 không dùng Claude Chat nữa: bàn phương án, lập kế hoạch và thực thi đều làm trong Claude Code.

## Vòng lặp làm việc (từ docs/WORKFLOW.md)

```
(a) LẬP KẾ HOẠCH (Claude Code): bàn phương án, nghiên cứu, soạn "prompt thực thi"
        │
(b) Người dùng duyệt prompt → Claude Code thực thi
        │
(c) CODE: cuối phiên cập nhật PROJECT_STATUS.md + HANDOVER.md
        │
(d) Phiên sau đọc trạng thái → lập prompt tiếp theo
```

---

## Phân vai rõ ràng

| Claude Code – lập kế hoạch | Claude Code – thực thi | Người dùng [USER] |
|---|---|---|
| Bàn ý tưởng, so sánh phương án kèm nguồn | Đọc/sửa file, chạy lệnh, kiểm thử, build, Git | Cung cấp dữ liệu, phê duyệt, khảo sát thực địa |
| Chốt quyết định kiến trúc, soạn prompt | Làm đúng phạm vi, KHÔNG tự mở rộng | Gửi sơ đồ, xác nhận yêu cầu, duyệt commit/deploy |
| KHÔNG sửa repo trước cổng duyệt | KHÔNG quyết định kiến trúc mới | Duyệt cài dependency trước |

**Quy ước nhãn trong ROADMAP.md:** `[CHAT]` (nay = lập kế hoạch trong Claude Code) `[AG]` `[USER]`

---

## Mẫu "prompt thực thi" chuẩn

Khi soạn prompt thực thi, dùng cấu trúc sau:

```
# VAI TRÒ
<Vai trò của Claude Code cho phiên này, 1–2 câu.>

# PHẠM VI
- Phase: <số/tên phase trong ROADMAP.md>
- Bước ROADMAP: <các bước [AG] cần làm, trích nguyên văn>
- NGOÀI phạm vi: <những gì không được làm phiên này>

# BỐI CẢNH
<Quyết định đã chốt; liên kết file liên quan; dữ liệu đầu vào cụ thể.>

# QUYẾT ĐỊNH ĐÃ CHỐT
- <Mỗi quyết định kiến trúc/công nghệ đã chốt, kèm lý do ngắn.>

# VIỆC CẦN LÀM (theo thứ tự)
1. ...
2. ...
3. ...

# RÀNG BUỘC
- Không cài dependency / không commit / không push khi chưa được phép (ghi rõ nếu được phép gì).
- Không ghi đè file: <danh sách file cần bảo vệ>.
- Quy ước: ID phòng F<tầng>_R<số>; đơn vị mét; Y lên (glTF).
- Gặp quyết định kiến trúc hoặc yêu cầu mơ hồ → dừng, ghi "Câu hỏi mở" vào ROADMAP.md.

# KIỂM THỬ
- <Lệnh/kiểm tra cụ thể và kết quả mong đợi; không tuyên bố đã test nếu chưa chạy.>

# DEFINITION OF DONE
- [ ] <tiêu chí đo được 1>
- [ ] <tiêu chí đo được 2>

# BÁO CÁO CUỐI
Kết quả / Thay đổi / Kiểm chứng / Còn lại / Tiếp theo.
Cập nhật PROJECT_STATUS.md và HANDOVER.md (kèm mục câu hỏi cho chủ dự án).
```

---

## Mẫu báo cáo cuối phiên

```
Kết quả: Hoàn thành / Một phần / Chưa
Thay đổi: <file/thành phần cụ thể>
Kiểm chứng: <lệnh đã chạy + kết quả thật; không bịa>
Còn lại: <lỗi, giới hạn, giả định, câu hỏi mở>
Tiếp theo: <bước kế tiếp; câu hỏi cho chủ dự án>
```

---

## Checklist đầu phiên (Antigravity)

- [ ] Đọc `ROADMAP.md`, `PROJECT_STATUS.md`, `HANDOVER.md`
- [ ] Kiểm tra `git status`, nhánh hiện tại, thay đổi chưa commit
- [ ] Xác định phase hiện tại và DoD
- [ ] Đối chiếu tài liệu với trạng thái thật trước khi tin một mục là "xong"

---

## Checklist cuối phiên (Antigravity)

- [ ] Cập nhật `PROJECT_STATUS.md` (trạng thái, checkpoint `CP<phase>.<số>`, ngày, bằng chứng)
- [ ] Cập nhật `HANDOVER.md` (đã làm, giả định dùng, lỗi còn lại, câu hỏi mở, câu hỏi cho chủ dự án)
- [ ] Báo cáo theo mẫu trên
- [ ] Không commit khi chưa được phép rõ ràng

---

## Quy ước checkpoint

`CP<phase>.<số>` (ví dụ `CP2.1` = tầng mẫu dựng xong).
Ghi vào `PROJECT_STATUS.md` cùng ngày và bằng chứng DoD thật.

---

## Khi gặp quyết định kiến trúc / yêu cầu mơ hồ

1. **DỪNG ngay**, không tự quyết.
2. Ghi vào mục "Câu hỏi mở" của `ROADMAP.md`.
3. Ghi vào mục câu hỏi cho chủ dự án của `HANDOVER.md`.
4. Hỏi thẳng người dùng trong phiên: `"Câu hỏi mở: <nội dung>."`

---

## Ví dụ câu hỏi mở cần hỏi chủ dự án

- Chọn phương án dựng 3D: A (Blender bpy), B (Three.js runtime), hay C (tay)?
- Nền tảng app: native Flutter/React Native hay PWA/WebXR?
- Gốc tọa độ thống nhất: góc nào của tòa nhà?
- Chiều cao tầng thực tế?
- Sai số định vị cho phép chính thức?
- Văn bản pháp luật dữ liệu cá nhân áp dụng?

---

## Tài liệu liên quan

- `CLAUDE.md` – quy tắc bất biến mỗi phiên
- `ROADMAP.md` – kế hoạch và DoD từng phase
- `PROJECT_STATUS.md` – trạng thái hiện tại
- `HANDOVER.md` – bàn giao phiên cuối
- `docs/WORKFLOW.md` – quy trình đầy đủ
