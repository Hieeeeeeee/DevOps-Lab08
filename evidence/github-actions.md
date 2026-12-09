# Kết quả GitHub Actions

Lượt CI tại commit `de916eb` chạy thành công toàn bộ bước kiểm chứng trên runner Ubuntu. [Lượt CI](https://github.com/Hieeeeeeee/DevOps-Lab08/actions/runs/48345803046)

| Kiểm tra | Kết quả thực tế |
|---|---|
| Node.js và HTTP local | 3/3 test qua |
| npm audit runtime | 0 lỗ hổng |
| Compose và Jenkinsfile | Kiểm tra cấu hình và lint tĩnh qua |
| Image baseline | 65.773.580 byte |
| Image production | 63.235.102 byte |
| Node, Redis và Nginx thực tế | Hai health check qua, Redis PING trả PONG, bộ đếm qua Nginx tăng từ 1 lên 2 |
| Dọn runner | Compose hoàn thành down và xóa volume |

Lượt CI kiểm chứng triển khai Compose. Chạy Jenkins CD và push lên Docker Hub vẫn cần môi trường và tài khoản riêng.
