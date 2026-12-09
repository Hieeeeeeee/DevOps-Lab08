# Lab 08 · Triển khai liên tục với Docker và Jenkins

Ứng dụng Node.js dùng Express, Docker Compose và Nginx reverse proxy. Khi chạy Compose, Redis lưu bộ đếm lượt truy cập. Khi chạy image độc lập ở giai đoạn CD, API vẫn hoạt động và trả `visits: null`.

## Chạy và kiểm thử local

```powershell
Set-Location app
npm ci
npm test
npm start
```

Mở `http://localhost:3000/` và `http://localhost:3000/health`. Dừng tiến trình Node trước khi chạy Docker ở cùng cổng. Bộ test dùng HTTP loopback và kiểm tra adapter Redis mô phỏng. Quay lại thư mục gốc trước khi chạy Compose.

Lượt kiểm thử local đã qua 3/3 test, và npm audit báo 0 lỗ hổng ở các dependency runtime. Compose và Jenkinsfile qua kiểm tra offline. [Kết quả Node và npm audit](evidence/node-tests-and-audit.txt) · [Kiểm tra cấu hình](evidence/config-checks.txt)

## Build image và chạy Compose

```powershell
docker build --target baseline -t devops-lab08-app:baseline .
docker build --target production -t devops-lab08-app:production .
docker image ls devops-lab08-app
docker compose up -d --build
docker compose ps
curl.exe --fail http://localhost:3000/health
curl.exe --fail http://localhost:8088/
curl.exe --fail http://localhost:8088/
docker compose down
```

Hai target dùng cùng base Node 22 Alpine. Target production chỉ nhận server và thư viện runtime từ bước build. Ghi kích thước thực tế thay vì dùng số liệu ví dụ. Redis chỉ mở trong mạng Compose; Nginx nhận cổng host `8088` và chuyển tiếp tới `app:3000`. Hai yêu cầu liên tiếp qua Nginx phải làm `visits` tăng.

## Chạy Jenkins CD

1. Trên host Linux chạy Docker, kiểm tra `docker info`, `git --version` và `java -version` (Java 21 cho Jenkins LTS). Có thể dùng controller ở Lab 07 trên cùng host. Trong Manage Jenkins → Nodes, tạo **Permanent Agent**, đặt một executor, thư mục làm việc có quyền ghi và nhãn `linux-docker`. Chọn **Launch agent by connecting it to the controller**. Chạy lệnh WebSocket mà trang node hiển thị ngay trên host Docker, sử dụng URL controller mà host truy cập được. Giữ tham số bí mật của agent ngoài repo và bằng chứng. Chờ agent Online rồi tạo Pipeline job trỏ repo Git, nhánh `*/main` và `Jenkinsfile`. Cài Git, Pipeline, Credentials Binding và Pipeline: Stage View nếu cần. Repo private cần credential riêng để đọc. [Cấu hình agent Jenkins](https://www.jenkins.io/doc/book/using/using-agents/)
2. Trên Docker Hub, tạo repository `devops-lab08-app` trong namespace có quyền sử dụng. Thêm Jenkins credential **Username with password** ID `lab08-dockerhub`, dùng token Docker Hub có quyền ghi. Đặt `DOCKERHUB_NAMESPACE` là namespace của repo image.
3. Chạy Build with Parameters. Pipeline checkout, build, kiểm tra user và cú pháp trong image, push hai tag rồi pull tag số build, deploy container và kiểm tra health/HTTP. Ở bước kiểm tra image, các phép kiểm tra là user runtime và cú pháp Node. Jenkins dừng khi một bước bắt buộc lỗi.
4. Trên máy host của Docker agent, chạy `curl --fail http://localhost:3000/health` và `curl --fail http://localhost:3000/`. Đối chiếu tag trong Docker Hub với Jenkins và chụp ảnh phiên thực. Dừng Compose trước khi chạy Jenkins để giải phóng cổng.
5. Dọn container Jenkins triển khai bằng `docker rm -f devops-lab08-cd`. Kiểm tra `docker ps -a` trên Docker host và `docker compose ps -a`. Giữ các tag đã phát hành để đối chiếu nếu còn cần.

## So sánh CI và CD

| Giai đoạn | Đầu vào | Kết quả kiểm tra |
|---|---|---|
| CI | Mã nguồn theo commit | Biên dịch được, test qua và artifact sẵn sàng |
| CD | Mã nguồn/image đủ điều kiện | Image lên registry, container đúng tag chạy và health qua |

Những kết quả Docker, Docker Hub và Jenkins chỉ ghi nhận sau khi chạy thật. Local HTTP test chưa xác nhận reverse proxy, Redis chạy container hoặc các stage triển khai.
