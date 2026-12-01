// Preserve existing bookmarks while keeping player statistics in one place.
export function canonicalRoute(route){return route==="/match-center/scorers"?"/stats":route;}

export function matchCenterView(route){
 const suffix=String(route).split("/")[2]||"";
 if(["standings","bracket"].includes(suffix))return {tab:suffix,kind:"all"};
 return {tab:"matches",kind:["upcoming","live","recent","pending"].includes(suffix)?suffix:"all"};
}

export function isMatchCenterRoute(route){return /^\/match-center(?:\/(?:standings|bracket|upcoming|live|recent|pending))?$/.test(route);}

export function activeSection(route){
  route=canonicalRoute(route);
  if(route==="/")return "/";
  if(route==="/teams"||route==="/register-team"||/^\/teams\/[^/]+$/.test(route))return "/teams";
  if(/^\/players\/[^/]+$/.test(route))return "/teams";
  if(isMatchCenterRoute(route)||/^\/match\/[^/]+$/.test(route))return "/match-center";
  if(route==="/news"||/^\/news\/[^/]+$/.test(route))return "/news";
  if(["/regulations","/stats","/login","/admin"].includes(route))return route;
  return null;
}

export function routeTitle(route){
  if(/^\/players\/[^/]+$/.test(route))return "Hồ sơ cầu thủ";
  return ({"/":"Trang chủ","/teams":"Đội bóng","/match-center":"Giải đấu","/news":"Tin tức","/regulations":"Điều lệ","/stats":"Thống kê","/login":"Đăng nhập","/admin":"Quản trị"})[activeSection(route)]||"Không tìm thấy trang";
}

export function statusText(status){
  return ({draft:"Nháp",registration:"Mở đăng ký",in_progress:"Đang thi đấu",completed:"Đã kết thúc"})[status]||"Chưa xác định";
}
