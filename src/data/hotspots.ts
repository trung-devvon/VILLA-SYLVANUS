export interface ArchitecturalHotspot {
  id: string;
  chapterId: number;
  floor: 1 | 2;
  title: string;
  category: string;
  materialSpec: string;
  summary: string;
  position: [number, number, number];
  inspectCamera: [number, number, number];
  inspectTarget: [number, number, number];
}

export const HOTSPOTS: ArchitecturalHotspot[] = [
  {
    id: "infinity-pool",
    chapterId: 2,
    floor: 1,
    title: "Hồ Bơi Tràn Viền Nhiệt Đới",
    category: "Cảnh quan Thủy sinh",
    materialSpec: "Mosaic Đá Bazan Đen · Hệ thống gia nhiệt 30°C · Thác tràn 17m",
    summary:
      "Bể bơi vô cực vươn mình ra thung lũng sương mù với máng tràn hạ cốt, thềm tắm nắng ngập nước và hệ đèn LED âm đổi sắc khi hoàng hôn.",
    position: [-0.2, 0.38, -11.2],
    inspectCamera: [3.2, 2.55, -15.6],
    inspectTarget: [-4.0, -0.05, -10.5],
  },
  {
    id: "outdoor-firepit",
    chapterId: 2,
    floor: 1,
    title: "Hố Lửa Lounge Ngoài Trời",
    category: "Không gian Thư giãn",
    materialSpec: "Đá Granite Khò Nhám · Sàn Gỗ Teak Miến Điện",
    summary:
      "Khu trò chuyện chìm bên mép hồ bơi với bàn lửa đá nguyên khối và băng ghế cong chống ẩm, lý tưởng cho tiệc rượu dưới bầu trời sao rừng thông.",
    position: [8.7, 0.55, -9.6],
    inspectCamera: [4.8, 2.3, -14.2],
    inspectTarget: [8.7, 0.4, -9.6],
  },
  {
    id: "suspended-hearth",
    chapterId: 3,
    floor: 1,
    title: "Lò Sưởi Treo Thép Đen",
    category: "Điêu khắc Nội thất",
    materialSpec: "Thép Cán Nóng Sơn Tĩnh Điện · Đế Bazan Nguyên Khối",
    summary:
      "Trục ống khói cao hơn 6m thả tự do từ trần thông tầng, buồng đốt 360 độ sưởi ấm toàn bộ không gian phòng khách mà không che chắn tầm nhìn ra rừng.",
    position: [-8.0, 1.35, -1.6],
    inspectCamera: [-3.4, 1.9, -2.5],
    inspectTarget: [-8.0, 1.25, -1.6],
  },
  {
    id: "boucle-lounge",
    chapterId: 3,
    floor: 1,
    title: "Sunken Lounge & Sofa Bouclé",
    category: "Phòng Khách Thông Tầng",
    materialSpec: "Vải Bouclé Dệt Tay · Đá Travertine Rãnh Sọc · Đồng Chải",
    summary:
      "Bộ sofa chữ L bo tròn hữu cơ đặt trên thảm len dệt thủ công, hướng trực diện ra hồ bơi vô cực qua hệ cửa kính lùa giấu tường rộng 5,6m.",
    position: [-4.6, 0.9, -0.6],
    inspectCamera: [-0.8, 2.2, -4.6],
    inspectTarget: [-4.6, 0.7, -0.6],
  },
  {
    id: "calacatta-island",
    chapterId: 3,
    floor: 1,
    title: "Đảo Bếp Calacatta Thác Đổ",
    category: "Không gian Ẩm thực",
    materialSpec: "Đá Marble Calacatta Viola Nguyên Tấm 4,5m · Gỗ Óc Chó",
    summary:
      "Đảo bếp nguyên khối vân mây tím sang trọng tích hợp bếp từ ẩn, vòi đồng thanh mảnh và 4 ghế quầy bar bọc da thuộc khâu tay.",
    position: [6.0, 1.05, 0.6],
    inspectCamera: [2.2, 2.05, -2.8],
    inspectTarget: [6.0, 0.95, 0.6],
  },
  {
    id: "wine-vault",
    chapterId: 3,
    floor: 1,
    title: "Hầm Rượu Kính Phát Sáng",
    category: "Bộ sưu tập Cá nhân",
    materialSpec: "Kính Low-Iron Khung Đồng · LED Hắt Khe 2700K · Sức chứa 120+ chai",
    summary:
      "Tủ trưng bày rượu vang kiểm soát nhiệt độ âm tường với ánh sáng hắt ấm tôn vinh từng chai rượu quý dọc theo phòng ăn gỗ nguyên tấm.",
    position: [10.0, 1.85, -0.2],
    inspectCamera: [5.4, 1.9, -1.2],
    inspectTarget: [10.0, 1.65, -0.2],
  },
  {
    id: "floating-staircase",
    chapterId: 3,
    floor: 1,
    title: "Cầu Thang Bay Đèn Hắt Âm",
    category: "Kết cấu Nghệ thuật",
    materialSpec: "14 Bậc Gỗ Sồi Nga Dày 10cm Ngàm Bê Tông · Lan Can Kính",
    summary:
      "Từng bậc gỗ nguyên khối vươn ra từ vách bê tông trần ván khuôn, tích hợp dải LED cảm ứng ánh sáng ấm dưới gầm dẫn lối lên tầng 2.",
    position: [1.6, 2.2, 4.4],
    inspectCamera: [-2.2, 2.3, -0.4],
    inspectTarget: [1.8, 2.1, 4.4],
  },
  {
    id: "forest-spa-tub",
    chapterId: 4,
    floor: 2,
    title: "Bồn Tắm Đá Forest Spa",
    category: "Tầng 2 · Master Sanctuary",
    materialSpec: "Đá Cẩm Thạch Xám Điêu Khắc Nguyên Khối · Kính Góc Không Khung",
    summary:
      "Đặt tại góc kính Panorama tầng 2 nhô ra giữa tán thông cao 6m, mang lại trải nghiệm ngâm mình giữa sương rừng với riêng tư tuyệt đối.",
    position: [8.4, 4.9, -6.3],
    inspectCamera: [6.8, 5.45, -2.1],
    inspectTarget: [8.4, 4.65, -6.3],
  },
];
