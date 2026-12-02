import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { useTournament } from "../context/TournamentContext";

const links=[["Đội bóng","#/teams"],["Lịch thi đấu & kết quả","#/match-center"],["Tin tức","#/news"],["Điều lệ","#/regulations"],["Thống kê","#/stats"]];
export default function Footer(){
  const {data}=useTournament();
  const tournament=data?.tournament;
  const motionUrl=new URL(window.location.href);
  const motionForced=motionUrl.searchParams.get("motion")==="on";
  if(motionForced)motionUrl.searchParams.delete("motion");else motionUrl.searchParams.set("motion","on");
  motionUrl.hash="#/";
  return <footer className="site-footer">
    <div className="site-container grid gap-8 py-10 md:grid-cols-[1.2fr_0.8fr_1fr] md:py-12">
      <div>
        <a href="#/" className="flex items-center gap-3"><span className="site-brand-mark" aria-hidden="true"><img src="/brand-logo-transparent.webp" alt="" width={44} height={44}/></span><span className="max-w-[245px] text-base font-extrabold leading-snug text-white">Hệ Thống Quản Lý Giải Bóng Đá</span></a>
        <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">Nền tảng quản lý giải bóng đá trực tuyến, hỗ trợ đăng ký đội bóng, quản lý lịch thi đấu, cập nhật kết quả, bảng xếp hạng và thống kê.</p>
      </div>
      <div>
        <h2 className="text-sm font-bold text-white">Khám phá</h2>
        <nav aria-label="Liên kết cuối trang" className="mt-3 grid gap-1">{links.map(([label,href])=><a className="inline-flex items-center gap-2 py-1.5 text-sm text-slate-300 hover:text-limeflash" key={href} href={href}><ChevronRight size={14} aria-hidden="true"/>{label}</a>)}</nav>
      </div>
      <div>
        <h2 className="text-sm font-bold text-white">Thông tin giải đấu</h2>
        {tournament?<div className="mt-3 space-y-3 break-words text-sm leading-6 text-slate-300">
          <p className="font-semibold text-white">{tournament.name}</p>
          <p className="flex items-start gap-2"><CalendarDays size={16} className="mt-1 shrink-0 text-limeflash" aria-hidden="true"/>{tournament.season}</p>
          {tournament.organizer&&<p><span className="font-semibold text-white">Đơn vị tổ chức:</span> {tournament.organizer}</p>}
          {tournament.venue&&<p className="flex items-start gap-2"><MapPin size={16} className="mt-1 shrink-0 text-limeflash" aria-hidden="true"/>{tournament.venue}</p>}
        </div>:<p className="mt-3 text-sm leading-6 text-slate-300">Chọn một giải đấu để xem thông tin đơn vị tổ chức.</p>}
      </div>
    </div>
    <div className="border-t border-white/10"><div className="site-container flex flex-col gap-2 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>Nền tảng quản lý giải đấu bóng đá</span><span>Thông tin được cập nhật từ hệ thống quản lý.</span><a className="font-semibold text-slate-300 underline underline-offset-2 hover:text-limeflash" href={motionUrl.pathname+motionUrl.search+motionUrl.hash}>{motionForced?"Hiệu ứng: dùng cài đặt thiết bị":"Bật hiệu ứng trang chủ"}</a></div></div>
  </footer>;
}
