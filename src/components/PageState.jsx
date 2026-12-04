import { AlertCircle, ArrowLeft, CalendarDays, RefreshCw } from "lucide-react";

export default function PageState({status,error,onRetry}){
  if(status==="loading")return <section className="site-container py-8 sm:py-12" aria-live="polite" aria-busy="true">
    <h1 className="sr-only">Đang tải giải đấu</h1>
    <p className="mb-4 text-sm font-medium text-slate-600">Đang tải dữ liệu giải đấu...</p>
    <div className="site-skeleton h-40 rounded-2xl sm:h-56" aria-hidden="true"/>
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-hidden="true">{[0,1,2].map(i=><div key={i} className="site-skeleton h-28 rounded-xl"/>)}</div>
  </section>;
  const missing=status==="not_found",empty=status==="empty";
  return <main className="site-container py-12 sm:py-20">
    <div className="site-surface mx-auto max-w-xl p-7 text-center sm:p-10" aria-live="polite">
      <span className={"mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl "+(missing||empty?"bg-emerald-50 text-pitch":"bg-red-50 text-red-700")}>{empty?<CalendarDays size={28}/>:<AlertCircle size={28}/>}</span>
      <h1 className="text-xl font-extrabold text-navypro sm:text-2xl">{missing?"Không tìm thấy trang":empty?"Chưa có giải đấu được công bố":"Không thể tải dữ liệu"}</h1>
      <p className="mt-3 break-words text-sm leading-6 text-slate-600">{missing?"Đường dẫn này không tồn tại. Bạn có thể trở về trang chủ.":empty?"Ban tổ chức chưa công bố giải đấu nào.":error||"Hãy kiểm tra kết nối và thử lại."}</p>
      {missing?<a href="#/" className="site-button site-button-primary mt-6"><ArrowLeft size={16}/> Trang chủ</a>:<button type="button" onClick={onRetry} className="site-button site-button-primary mt-6"><RefreshCw size={16}/> Thử lại</button>}
    </div>
  </main>;
}
