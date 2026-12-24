// Cấu hình Firebase (lấy từ project duy-a7924).
// Lưu ý: apiKey của Firebase Web là định danh công khai, không phải mật khẩu.
// Bảo mật dữ liệu nằm ở Firestore Rules (xem file firestore.rules).
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBwz3jmy88euUi4w_0Ak1J_Vd9IIY8nNMg",
  authDomain: "duy-a7924.firebaseapp.com",
  projectId: "duy-a7924",
  storageBucket: "duy-a7924.firebasestorage.app",
  messagingSenderId: "991068170435",
  appId: "1:991068170435:web:6d1048040c438d737eda76",
  measurementId: "G-R4YH0DMDC0",
};

export const FIREBASE_VERSION = "11.6.1";

// Tên collection lưu người chơi + bảng xếp hạng (tách riêng để không đụng app khác)
export const PLAYERS_COLLECTION = "kysudien_players";
