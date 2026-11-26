import * as THREE from "three";

export interface ChapterDefinition {
  id: number;
  indexLabel: string;
  title: string;
  architecturalTag: string;
  description: string;
  metricLabel: string;
  progressStart: number;
  progressEnd: number;
  snapProgress: number;
  dayPhaseTarget: number;
}

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 0,
    indexLabel: "01",
    title: "Khởi Nguyên Giữa Đại Ngàn",
    architecturalTag: "Tọa độ +1.420m · Thung lũng Thông Nguyên sinh",
    description:
      "Nằm ẩn mình trên triền đá bazan giữa khu rừng thông cổ thụ, Villa Sylvanus hiện ra qua màn sương bình minh với mái xanh phủ rêu hòa quyện cùng địa hình tự nhiên.",
    metricLabel: "1.280 m² Khuôn viên",
    progressStart: 0.0,
    progressEnd: 0.11,
    snapProgress: 0.03,
    dayPhaseTarget: 0.06,
  },
  {
    id: 1,
    indexLabel: "02",
    title: "Tuyệt Tác Treo Lơ Lửng",
    architecturalTag: "Kết cấu Console Thép – Bê tông Ván khuôn",
    description:
      "Khối kiến trúc tầng 2 vươn nhịp 2,6m qua mép hiên mà không cần cột chống góc, tạo hiệu ứng bay bổng giữa tán rừng với phần gầm ốp gỗ tuyết tùng hắt sáng.",
    metricLabel: "Nhịp vươn 2,6m",
    progressStart: 0.11,
    progressEnd: 0.21,
    snapProgress: 0.15,
    dayPhaseTarget: 0.22,
  },
  {
    id: 2,
    indexLabel: "03",
    title: "Mặt Nước Vô Cực",
    architecturalTag: "Hồ bơi Nước ấm 17m · Sàn Teak Miến Điện",
    description:
      "Hồ bơi tràn viền 2 tầng đổ thác xuống máng đá bazan, phản chiếu rừng thông và tia nắng nhảy múa qua lớp caustics dưới đáy mosaic, nối liền lounge hố lửa ngoài trời.",
    metricLabel: "17 × 5,4m Tràn viền",
    progressStart: 0.21,
    progressEnd: 0.37,
    snapProgress: 0.25,
    dayPhaseTarget: 0.4,
  },
  {
    id: 3,
    indexLabel: "04",
    title: "Tâm Điểm Xa Hoa",
    architecturalTag: "Phòng khách Thông tầng · Đảo bếp Calacatta",
    description:
      "Bước qua hệ cửa kính lùa giấu tường rộng 5,6m vào đại sảnh cao 7,4m: sofa Bouclé ôm sát lò sưởi treo trung tâm, cầu thang bay phát sáng và hầm rượu kính 120+ chai.",
    metricLabel: "Trần thông tầng 7,4m",
    progressStart: 0.37,
    progressEnd: 0.65,
    snapProgress: 0.44,
    dayPhaseTarget: 0.56,
  },
  {
    id: 4,
    indexLabel: "05",
    title: "Ốc Đảo Riêng Tư",
    architecturalTag: "Master Suite Tầng 2 · Forest Spa",
    description:
      "Nắng chiều vàng nhuộm ấm phòng ngủ Master vươn ra tán cây cùng bồn tắm đá nguyên khối đặt ngay góc kính Panorama 2 mặt nhìn thẳng xuống rừng thông thẳm.",
    metricLabel: "Suite 164 m²",
    progressStart: 0.65,
    progressEnd: 0.88,
    snapProgress: 0.74,
    dayPhaseTarget: 0.74,
  },
  {
    id: 5,
    indexLabel: "06",
    title: "Hoàng Hôn Rừng Thẳm",
    architecturalTag: "Chuyển pha Blue Hour · Thắp sáng Toàn khu",
    description:
      "Khi mặt trời khuất sau dãy thông, toàn bộ hệ đèn 2700K nội thất, khe LED hồ bơi, gầm console và đom đóm rừng đồng loạt bừng sáng như chiếc đèn lồng giữa đại ngàn.",
    metricLabel: "Phiên bản Độc bản",
    progressStart: 0.88,
    progressEnd: 1.0,
    snapProgress: 0.98,
    dayPhaseTarget: 0.96,
  },
];

/**
 * 29 synchronized pairs evaluated with CatmullRomCurve3.getPoint(t):
 * - Perpendicular approach/exit anchor pairs at every doorway opening:
 *   1) Ground Floor 5.6m South Pocket Slider (Z = -6.0, open X in [-6.8, -1.2], center X = -4.0)
 *   2) Double-Height West Void Ascent (retreat horizontally to X <= -2.2 BEFORE climbing Y 1.98 -> 5.55)
 *   3) Floor 2 West Mezzanine Open Portal (X = -1.0, open Z in [-0.85, +3.75], center Z = +0.6)
 *   4) Master Sky Balcony 4.0m Open Doorway (Z = -7.2, open X in [1.0, 5.0], center X = 3.0, Y >= 5.58)
 */
export const CAMERA_POS_WAYPOINTS: THREE.Vector3[] = [
  // Ch 01 (0..2): Aerial dawn canopy descent
  new THREE.Vector3(-22, 16.5, -31),
  new THREE.Vector3(-17.5, 11.5, -24.5),
  new THREE.Vector3(-15.5, 7.2, -19.5),

  // Ch 02 (3..5): Cantilevered cliff & architectural reveal
  new THREE.Vector3(-16.2, 3.6, -15.2),
  new THREE.Vector3(-13.8, 2.2, -12.6),
  new THREE.Vector3(-10.2, 1.95, -16.2),

  // Ch 03 (6..8): Elevated skim over infinity weir -> shallow shelf, caustics & fire pit
  new THREE.Vector3(-7.8, 2.35, -16.4),
  new THREE.Vector3(-3.6, 2.28, -15.6),
  new THREE.Vector3(2.4, 2.05, -14.4),

  // Ch 04 Entry (9..11): Perpendicular alignment through center of 5.6m Ground South Slider (X = -4.0, Z = -6.0)
  new THREE.Vector3(-3.8, 1.82, -10.0),
  new THREE.Vector3(-4.0, 1.82, -8.2),
  new THREE.Vector3(-4.0, 1.82, -6.0),

  // Ch 04 Interior (12..16): Great Room -> Kitchen Island, Wine Vault & Floating Staircase
  new THREE.Vector3(-3.9, 1.88, -3.5),
  new THREE.Vector3(-2.1, 1.92, -3.3),
  new THREE.Vector3(1.5, 2.04, -3.8),
  new THREE.Vector3(1.5, 1.98, 0.2),

  // Ch 04->05 Vertical Void Ascent (16..20): Retreat strictly into West Void (X <= -2.2) BEFORE climbing Y!
  new THREE.Vector3(-2.4, 1.98, 0.75),
  new THREE.Vector3(-2.75, 3.3, 0.75),
  new THREE.Vector3(-2.6, 5.55, 0.65),
  new THREE.Vector3(-1.0, 5.55, 0.6),
  new THREE.Vector3(0.35, 5.55, 0.2),

  // Ch 05 Master Suite & Forest Spa (21..24): Safe South-of-partition corridor (Z <= -2.6)
  new THREE.Vector3(-0.35, 5.58, -4.4),
  new THREE.Vector3(4.8, 5.5, -3.4),
  new THREE.Vector3(6.8, 5.42, -3.1),
  new THREE.Vector3(3.8, 5.54, -4.8),

  // Ch 06 Exit (25..29): Perpendicular alignment through 4m Master Balcony Doorway (X = 3.0, Z = -7.2) above 5.2m glass rail
  new THREE.Vector3(3.0, 5.62, -5.8),
  new THREE.Vector3(3.0, 5.74, -7.2),
  new THREE.Vector3(3.0, 5.96, -9.3),
  new THREE.Vector3(6.5, 6.25, -15.5),
  new THREE.Vector3(14.0, 8.8, -26.0),
];

export const CAMERA_TARGET_WAYPOINTS: THREE.Vector3[] = [
  // Ch 01
  new THREE.Vector3(0, 3.2, -3.5),
  new THREE.Vector3(-1.0, 2.8, -4.0),
  new THREE.Vector3(-2.0, 2.2, -5.0),

  // Ch 02
  new THREE.Vector3(-3.0, 2.4, -5.5),
  new THREE.Vector3(1.2, 2.5, -6.2),
  new THREE.Vector3(0.5, 2.0, -6.5),

  // Ch 03
  new THREE.Vector3(-3.2, -0.35, -10.5),
  new THREE.Vector3(0.4, -0.3, -10.0),
  new THREE.Vector3(6.8, 0.4, -9.6),

  // Ch 04 Entry
  new THREE.Vector3(-4.4, 1.5, -4.8),
  new THREE.Vector3(-5.0, 1.4, -2.5),
  new THREE.Vector3(-5.6, 1.38, -1.5),

  // Ch 04 Interior
  new THREE.Vector3(-6.4, 1.35, -1.3),
  new THREE.Vector3(3.8, 1.4, -0.4),
  new THREE.Vector3(5.2, 1.75, 1.2),
  new THREE.Vector3(4.6, 1.5, 0.4),

  // Ch 04->05 Void Ascent
  new THREE.Vector3(0.5, 2.6, 2.6),
  new THREE.Vector3(-1.5, 4.1, 1.2),
  new THREE.Vector3(1.8, 4.9, -2.5),
  new THREE.Vector3(2.4, 4.85, -3.2),
  new THREE.Vector3(2.6, 4.78, -3.5),

  // Ch 05 Master & Spa
  new THREE.Vector3(2.8, 4.72, -3.5),
  new THREE.Vector3(8.2, 4.65, -5.8),
  new THREE.Vector3(8.4, 4.65, -6.3),
  new THREE.Vector3(3.0, 4.9, -7.8),

  // Ch 06 Exit
  new THREE.Vector3(2.4, 4.95, -9.4),
  new THREE.Vector3(1.6, 4.65, -10.8),
  new THREE.Vector3(0.5, 3.85, -12.4),
  new THREE.Vector3(0.5, 2.8, -5.5),
  new THREE.Vector3(0.0, 2.6, -4.5),
];

export const CAMERA_POS_CURVE = new THREE.CatmullRomCurve3(
  CAMERA_POS_WAYPOINTS,
  false,
  "catmullrom",
  0.42
);

export const CAMERA_TARGET_CURVE = new THREE.CatmullRomCurve3(
  CAMERA_TARGET_WAYPOINTS,
  false,
  "catmullrom",
  0.42
);

export function getChapterIndexForProgress(progress: number): number {
  const p = Math.max(0, Math.min(0.9999, progress));
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (p >= CHAPTERS[i].progressStart && p < CHAPTERS[i].progressEnd) {
      return i;
    }
  }
  return CHAPTERS.length - 1;
}

export function mapTimeModeToDayPhase(
  timeMode: "scroll" | "dawn" | "noon" | "golden" | "twilight",
  scrollProgress: number
): number {
  switch (timeMode) {
    case "dawn":
      return 0.06;
    case "noon":
      return 0.36;
    case "golden":
      return 0.72;
    case "twilight":
      return 0.96;
    case "scroll":
    default: {
      const clamped = Math.max(0, Math.min(1, scrollProgress));
      return THREE.MathUtils.lerp(0.05, 0.98, Math.pow(clamped, 1.05));
    }
  }
}
