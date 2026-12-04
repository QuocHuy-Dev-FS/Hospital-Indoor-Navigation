# Đánh giá nhu cầu Supabase hiện tại

**Ngày:** 2026-11-27 15:34 (Asia/Saigon)  
**Yêu cầu:** Xác định dự án hiện tại có cần Supabase không; nếu có, tích hợp client và chạy SQL trên project được cung cấp.

## Kết luận

Hiện chưa cần tích hợp Supabase. Dự án vẫn ở phase Chuẩn bị, chờ DoD Phase 0; quyết định backend thuộc Phase 1. Admin và phát hành dữ liệu bản đồ có phiên bản nằm ở Phase 8. Chưa có use case backend hoặc schema đã chốt để triển khai.

Repo dùng Vite 5 và Three.js, đóng gói dữ liệu JSON mẫu vào `dist`. Viewer, A* và PDR chạy phía client; PDR giữ trạng thái trong RAM. Đây là prototype offline-first, chưa cần tài khoản cho người đi đường. Tài liệu riêng tư yêu cầu định vị và tính đường trên thiết bị, đồng thời cần xác nhận phạm vi công bố và nơi lưu trữ dữ liệu bản đồ bệnh viện.

## Đối chiếu đoạn cấu hình được gửi

- `page.tsx`, `next/headers`, `next/server`, `NEXT_PUBLIC_*` và cookie middleware là luồng Next.js; repo hiện không dùng Next.js.
- Quickstart Supabase cho dự án Vite khởi tạo client trình duyệt bằng `@supabase/supabase-js` và biến `import.meta.env.VITE_SUPABASE_*`. `@supabase/ssr` không cần cho prototype Vite hiện tại.
- Truy vấn `todos` là ví dụ; repo chưa có bằng chứng bảng đó tồn tại hoặc có schema SQL cụ thể cần chạy.
- Connector Supabase được kiểm tra ở chế độ chỉ đọc. Danh sách project khả dụng không có project ref khớp URL được cung cấp, nên chưa xác minh quyền truy cập vào target project.

## Trạng thái thay đổi và kiểm chứng

`git status` cho thấy nhiều thay đổi chưa commit có sẵn, gồm `package.json`, `README.md`, `PROJECT_STATUS.md`, `HANDOVER.md`, `src/main.js`, `vite.config.js`, `docs/ARCHITECTURE.md` cùng các file khác. Không file nào trong số đó bị sửa trong lượt này.

Đã đọc tài liệu phase/kiến trúc/riêng tư, `package.json`, lockfile và mã liên quan; đã kiểm tra danh sách project Supabase bằng connector. Không cài dependency, sửa mã hoặc env, chạy SQL, test hay build.

## Quyết định tiếp theo

Sau khi đạt DoD Phase 0, chốt nhu cầu backend/hosting ở Phase 1 cùng giới hạn lưu trữ do bệnh viện đặt ra. Chỉ cân nhắc Supabase khi có use case như phân phối bản đồ dùng chung hoặc admin có phân quyền. Nếu được chọn, cần truy cập đúng project và chốt schema, RLS/grants cùng nhu cầu SQL trước khi triển khai.

## Nguồn chính thức

- [Supabase React/Vite quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs#7-create-the-supabase-client)
- [Supabase Next.js server-side auth](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)
- [Supabase API key types](https://supabase.com/docs/guides/getting-started/api-keys#key-types)
- [Supabase MCP configuration](https://supabase.com/docs/guides/ai-tools/mcp#configuration-options)
