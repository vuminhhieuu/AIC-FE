# Frontend API Integration Guide

Tài liệu này cung cấp thông tin kỹ thuật cần thiết cho lập trình viên Backend để tích hợp với hệ thống Frontend.

## 1. Tổng quan Luồng Tích hợp

- **Môi trường**: Frontend sử dụng `axios` để thực hiện các yêu cầu HTTP.
- **Cấu hình**: Toàn bộ cấu hình API (URL cơ sở, endpoints) nằm trong `frontend/src/config/api.config.js`.
- **API Mock**: Tất cả các lệnh gọi API hiện đang được giả lập (mock) trong `frontend/src/services/searchApi.js`. Backend developer có thể tham khảo file này để xem cấu trúc payload chính xác. Để chuyển sang API thật, chỉ cần comment khối `MOCK LOGIC` và uncomment khối `REAL API LOGIC`.

## 2. Hướng dẫn Chạy Frontend để Test

1.  **Điều hướng đến thư mục frontend**:
    ```bash
    cd frontend
    ```
2.  **Cài đặt dependencies**:
    ```bash
    pnpm install
    ```
3.  **Chạy development server**:
    ```bash
    pnpm dev
    ```
    Frontend sẽ chạy tại `http://localhost:5173`. Bạn có thể trỏ API của frontend tới môi trường backend local của bạn bằng cách sửa file `frontend/src/config/api.config.js`.

## 3. Hợp đồng API (API Contracts)

Đây là chi tiết về các request mà frontend sẽ gửi và cấu trúc response mà nó mong đợi.

---

### **Endpoint: `POST /api/search/text`**

-   **Chức năng**: Tìm kiếm theo một hoặc nhiều truy vấn văn bản.
-   **Request Body**:
    ```json
    {
      "queries": [
        { "original": "a running dog", "translated": "một con chó đang chạy" },
        { "original": "a cat on the roof", "translated": "một con mèo trên mái nhà" }
      ],
      "topK": 50,
      "model": "model_a"
    }
    ```
    -   `queries`: Một mảng các object. Mỗi object chứa văn bản gốc và văn bản đã được dịch. Backend nên sử dụng cả hai để tối ưu kết quả.
    -   `model`: Chuỗi định danh model được người dùng chọn (`model_a`, `model_b`, etc.).

---

### **Endpoint: `POST /api/search/sketch`**

-   **Chức năng**: Tìm kiếm theo bản phác thảo.
-   **Request Body**:
    ```json
    {
      "topK": 50,
      "model": "model_a",
      "scenes": [
        {
          "objects": [
            { "id": "person", "x": 100, "y": 50, "width": 45, "height": 45 },
            { "id": "BLUE", "x": 200, "y": 150, "width": 30, "height": 30 }
          ]
        },
        { "objects": [ /* objects for next scene */ ] }
      ]
    }
    ```
    -   `scenes`: Một mảng chứa 2 scene (current và next).
    -   `objects`: Mỗi object có một `id` (chuỗi định danh cho vật thể hoặc màu sắc), tọa độ `x`, `y` và kích thước `width`, `height`. Danh sách `id` có thể xem trong `frontend/src/config/constants.js` (`SKETCH_CONFIG`).

---

### **Endpoint: `GET /api/search/by-id`**

-   **Chức năng**: Tìm kiếm theo `frameId` và/hoặc `videoId`.
-   **Query Params**: `/api/search/by-id?frameId=frame_123&videoId=video_abc`

---

### **Endpoint: `POST /api/results/rerank`**

-   **Chức năng**: Tinh chỉnh lại kết quả tìm kiếm dựa trên một tập các khung hình do người dùng chọn.
-   **Request Body**:
    ```json
    {
      "frames": [
        { "id": "frame_123", "videoId": "video_abc" },
        { "id": "frame_456", "videoId": "video_xyz" }
      ]
    }
    ```

---

### **Endpoint: `GET /api/results/nearby-frames`**

-   **Chức năng**: Lấy các khung hình lân cận (về mặt thời gian) của một khung hình cụ thể.
-   **Query Params**: `/api/results/nearby-frames?frameId=frame_123&videoId=video_abc`

---

### **Endpoint: `POST /api/results/submit`**

-   **Chức năng**: Gửi một kết quả đến API của ban tổ chức (hoặc một hệ thống bên ngoài).
-   **Request Body**:
    ```json
    {
      "frameId": "frame_123",
      "videoId": "video_abc"
    }
    ```
-   **Expected Response Body**:
    ```json
    {
      "success": true,
      "message": "Submission successful."
    }
    ```

---

### **Cấu trúc Response chung cho các lệnh tìm kiếm**

Tất cả các endpoint tìm kiếm (`text`, `sketch`, `by-id`, `rerank`, `nearby-frames`) đều phải trả về cấu trúc sau:

```json
{
  "count": 120,
  "results": [
    {
      "id": "frame_12345",
      "videoId": "video_abc",
      "timestamp": "00:02:30.500",
      "thumbnail": "https://path/to/thumbnail/image.jpg",
      "score": 0.987
    }
    // ... more results
  ]
}
```

-   `count`: Tổng số kết quả tìm được.
-   `results`: Một mảng các object kết quả.

---

### **Endpoint (Mock): `POST /api/utils/translate`**

-   **Chức năng**: Dịch văn bản (hiện đang được mock trong frontend, nhưng backend nên có endpoint này).
-   **Request Body**:
    ```json
    {
      "text": "a running dog",
      "targetLang": "vi"
    }
    ```
-   **Expected Response Body**:
    ```json
    {
      "translation": "một con chó đang chạy"
    }
    ```

---

## 4. Chi tiết Cấu hình Frontend

Đây là thông tin chi tiết hơn về các file cấu hình, có thể hữu ích cho việc debug hoặc hiểu sâu hơn về dữ liệu mà frontend gửi đi.

### Cấu hình Hằng số (`constants.js`)

-   **File**: `frontend/src/config/constants.js`
-   **Mục đích**: Chứa tất cả các hằng số logic và UI.
-   **Các mục quan trọng Backend cần biết**:
    -   **`SKETCH_CONFIG`**: Đây là nơi định nghĩa các `id` cho vật thể và màu sắc (ví dụ: `person`, `car`, `BLUE`). Backend có thể cần tham chiếu danh sách này để diễn giải chính xác payload từ request `searchBySketch`.
    -   **`SHORTCUTS`**: Định nghĩa tất cả các phím tắt được sử dụng trong ứng dụng. Phần này chủ yếu dành cho logic của frontend nhưng giúp backend hiểu tại sao một số hành động có thể được người dùng trigger nhanh chóng.
    -   **`UI_TEXT` và `MESSAGES`**: Chứa toàn bộ các chuỗi văn bản hiển thị trên giao diện, bao gồm cả các thông báo lỗi và thành công.

---

## 5. Lịch sử Phát triển

Phần này tóm tắt các tính năng chính và các cải tiến đã được triển khai trong quá trình phát triển frontend.


