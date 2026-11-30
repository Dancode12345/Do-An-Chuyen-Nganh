export function activeSection(route){
  if(route==="/")return "/";
  if(route==="/teams"||/^\/teams\/[^/]+$/.test(route))return "/teams";
  if(route==="/match-center"||/^\/match\/[^/]+$/.test(route))return "/match-center";
  if(route==="/news"||/^\/news\/[^/]+$/.test(route))return "/news";
  if(["/regulations","/stats","/login","/admin"].includes(route))return route;
  return null;
}

export function routeTitle(route){
  return ({"/":"Trang chủ","/teams":"Đội bóng","/match-center":"Giải đấu","/news":"Tin tức","/regulations":"Điều lệ","/stats":"Thống kê","/login":"Đăng nhập","/admin":"Quản trị"})[activeSection(route)]||"Không tìm thấy trang";
}

export function statusText(status){
  return ({draft:"Nháp",registration:"Mở đăng ký",in_progress:"Đang thi đấu",completed:"Đã kết thúc"})[status]||"Chưa xác định";
}
