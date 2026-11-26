import { FormEvent, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useExperienceStore } from "../state/useExperienceStore";

export function PrivateViewingDrawer() {
  const viewingDrawerOpen = useExperienceStore((s) => s.viewingDrawerOpen);
  const specsOpen = useExperienceStore((s) => s.specsOpen);
  const setViewingDrawerOpen = useExperienceStore((s) => s.setViewingDrawerOpen);
  const setSpecsOpen = useExperienceStore((s) => s.setSpecsOpen);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [visitDate, setVisitDate] = useState("2026-12-12");
  const [arrivalMethod, setArrivalMethod] = useState<"car" | "heli">("car");
  const [submitted, setSubmitted] = useState(false);

  const isOpen = viewingDrawerOpen || specsOpen;
  if (!isOpen) return null;

  const closeAll = () => {
    setViewingDrawerOpen(false);
    setSpecsOpen(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex justify-end bg-[#090D0B]/55 backdrop-blur-sm">
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-[#ECE8DF]/12 bg-[#0C120F] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#ECE8DF]/10 pb-4">
          <div>
            <p className="text-[11px] font-medium text-[#C8A472]">
              {specsOpen ? "Hồ sơ Kỹ thuật & Vật liệu" : "Đặt lịch Tham quan Riêng tư"}
            </p>
            <h3 className="mt-1 font-serif text-3xl font-normal text-[#ECE8DF]">
              Villa Sylvanus
            </h3>
          </div>
          <button
            type="button"
            onClick={closeAll}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE8DF]/15 text-[#8A968D] hover:border-[#C8A472]/50 hover:text-[#ECE8DF]"
            aria-label="Đóng cửa sổ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {specsOpen ? (
          <div className="mt-6 space-y-6 text-sm">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Diện tích Khuôn viên", "1.280 m²"],
                ["Diện tích Sử dụng", "540 m² (2 Tầng)"],
                ["Hồ bơi Vô cực", "17 × 5,4 m Nước ấm"],
                ["Cao độ Địa hình", "+1.420 m Rừng thông"],
                ["Thông tầng Sảnh", "7,4 m Kính Low-Iron"],
                ["Hầm rượu Bảo quản", "120+ chai Điều hòa"],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl border border-[#ECE8DF]/10 bg-[#121915] p-3.5">
                  <p className="text-[11px] text-[#8A968D]">{label}</p>
                  <p className="mt-1 font-serif text-lg text-[#ECE8DF]">{val}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#ECE8DF]/10 pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#C8A472]">
                Bảng Vật liệu Kiến trúc
              </h4>
              <ul className="space-y-2.5 text-xs leading-relaxed text-[#ECE8DF]/80">
                <li>
                  <strong className="text-[#ECE8DF]">Kết cấu Chính:</strong> Bê tông ván khuôn lộ vân, thép hình chữ I nhô nhịp 4,5m không cột góc.
                </li>
                <li>
                  <strong className="text-[#ECE8DF]">Sàn & Lam Trần:</strong> Gỗ Teak Miến Điện chống ẩm ngoài trời; gỗ Tuyết tùng & Sồi Nga bên trong.
                </li>
                <li>
                  <strong className="text-[#ECE8DF]">Đá Tự nhiên:</strong> Marble Calacatta Viola thác đổ tại đảo bếp & Travertine nguyên khối phòng khách.
                </li>
                <li>
                  <strong className="text-[#ECE8DF]">Tiện nghi Độc bản:</strong> Lò sưởi treo thép đen 360°, bồn tắm đá Forest Spa và hệ đèn hắt 2700K tự động.
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                setSpecsOpen(false);
                setViewingDrawerOpen(true);
              }}
              className="w-full rounded-xl bg-[#C8A472] py-3 text-xs font-semibold text-[#090D0B] transition hover:bg-[#d6b688]"
            >
              Chuyển sang Đặt lịch Private Viewing
            </button>
          </div>
        ) : submitted ? (
          <div className="mt-10 rounded-2xl border border-[#C8A472]/35 bg-[#121915] p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#C8A472]" />
            <h4 className="mt-4 font-serif text-2xl text-[#ECE8DF]">
              Đã tiếp nhận yêu cầu
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-[#8A968D]">
              Giám đốc Tư vấn Tài sản Độc bản sẽ liên hệ trực tiếp với <strong className="text-[#ECE8DF]">{name}</strong> qua số <strong className="text-[#ECE8DF]">{phone}</strong> để xác nhận lịch đón tiếp riêng ngày <strong className="text-[#ECE8DF]">{visitDate}</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                closeAll();
              }}
              className="mt-6 rounded-xl border border-[#ECE8DF]/20 px-5 py-2.5 text-xs text-[#ECE8DF] hover:border-[#C8A472]"
            >
              Quay lại Khám phá 3D
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <p className="text-xs leading-relaxed text-[#8A968D]">
              Mỗi lượt tham quan chỉ đón tiếp tối đa 01 gia chủ để đảm bảo sự tĩnh lặng tuyệt đối giữa rừng thông.
            </p>

            <div>
              <label className="block text-xs text-[#ECE8DF]/85">Họ và Tên</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Minh Hoàng"
                className="mt-1.5 w-full rounded-xl border border-[#ECE8DF]/15 bg-[#121915] px-3.5 py-2.5 text-sm text-[#ECE8DF] placeholder-[#8A968D]/60 focus:border-[#C8A472] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#ECE8DF]/85">Số điện thoại / WhatsApp</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+84 909 xxx xxx"
                className="mt-1.5 w-full rounded-xl border border-[#ECE8DF]/15 bg-[#121915] px-3.5 py-2.5 text-sm text-[#ECE8DF] placeholder-[#8A968D]/60 focus:border-[#C8A472] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#ECE8DF]/85">Ngày dự kiến tham quan</label>
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECE8DF]/15 bg-[#121915] px-3.5 py-2.5 text-sm text-[#ECE8DF] focus:border-[#C8A472] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#ECE8DF]/85">Hình thức Di chuyển</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setArrivalMethod("car")}
                  className={`rounded-xl border px-3 py-2.5 text-xs transition ${
                    arrivalMethod === "car"
                      ? "border-[#C8A472] bg-[#C8A472]/15 text-[#ECE8DF]"
                      : "border-[#ECE8DF]/15 text-[#8A968D]"
                  }`}
                >
                  Xe Limousine Riêng
                </button>
                <button
                  type="button"
                  onClick={() => setArrivalMethod("heli")}
                  className={`rounded-xl border px-3 py-2.5 text-xs transition ${
                    arrivalMethod === "heli"
                      ? "border-[#C8A472] bg-[#C8A472]/15 text-[#ECE8DF]"
                      : "border-[#ECE8DF]/15 text-[#8A968D]"
                  }`}
                >
                  Trực thăng Bãi đáp Rừng
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-[#C8A472] py-3 text-xs font-semibold text-[#090D0B] transition hover:bg-[#d8b88a]"
            >
              Xác nhận Yêu cầu Đón tiếp
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
