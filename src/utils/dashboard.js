export function dashboardProgress(counts){
 const total=Number(counts.matches),done=Number(counts.finished);
 return Number.isSafeInteger(total)&&total>0&&Number.isSafeInteger(done)&&done>=0&&done<=total?Math.round(done/total*100):0;
}

export function dashboardTasks(data){
 const c=data.counts,s=data.status,tasks=[];
 const add=(id,title,detail,panel,count=null,level="normal")=>tasks.push({id,title,detail,panel,count,level});
 const editable=s==="draft"||s==="registration";
 if(editable&&c.pending>0)add("pending","Duyệt đội đăng ký",c.matches?"Đã lập lịch; xem lại danh sách, không tự thay đổi đội.":"Kiểm tra yêu cầu trước khi phê duyệt.","roster",c.pending,"attention");
 if(editable&&(c.understrength??c.withoutPlayers)>0)add("roster","Bổ sung danh sách cầu thủ","Đội đã duyệt chưa đủ quân số.","roster",c.understrength??c.withoutPlayers,"attention");
 if(c.pendingReports>0)add("reports","Duyệt biên bản trọng tài","Kiểm tra và công bố kết quả chính thức.","staff",c.pendingReports,"attention");
 if(["registration","in_progress"].includes(s)&&!data.isDemo&&c.unassignedMatches>0)add("referee","Kiểm tra phân công trọng tài","Các trận chưa phân công trọng tài.","staff",c.unassignedMatches);
 if(editable&&data.format==="group_knockout"&&c.ungrouped>0)add("group","Kiểm tra phân bảng","Đội đã duyệt chưa được phân bảng.","roster",c.ungrouped,"attention");
 if(s==="draft")add("open","Mở đăng ký","Giải đang ở trạng thái nháp.","tournaments");
 if(s==="registration"&&!data.isPublished&&!data.isDemo)add("publish","Công bố giải đấu","Giải đang mở đăng ký nhưng chưa hiển thị công khai.","tournaments");
 if(s==="registration"&&!c.matches&&c.approved>=2)add("schedule","Chuẩn bị lịch thi đấu","Kiểm tra thể thức, đội và bảng trước khi sinh lịch.","competition");
 if(s==="registration"&&c.matches&&c.undated===0)add("start","Kiểm tra điều kiện bắt đầu","Lịch đã được lập. Xác nhận điều kiện trước khi bắt đầu.","tournaments");
 if(s==="in_progress"&&c.overdue>0)add("overdue","Trận quá giờ chưa có kết quả","Giờ dự kiến đã qua nhưng trận vẫn ở trạng thái chưa đấu.","competition",c.overdue,"attention");
 if(s!=="completed"&&c.undated>0)add("undated","Bổ sung giờ thi đấu","Trận chưa xác định thời gian.","competition",c.undated,"attention");
 if(s==="in_progress"&&c.live>0)add("live","Cập nhật trận đang diễn ra","Theo dõi tỷ số và biên bản trận.","competition",c.live);
 if(s==="in_progress"&&c.matches>0&&c.finished===c.matches)add("advance","Kiểm tra vòng tiếp theo / kết thúc","Toàn bộ trận đã lập đã kết thúc; kiểm tra thể thức trước khi xác nhận.","competition");
 if(c.needsReview>0)add("review","Biên bản cần đối chiếu",s==="completed"?"Giải đã khóa, chỉ xem và đối chiếu dữ liệu.":"Một số trận kết thúc chưa đủ chi tiết.","competition",c.needsReview,"attention");
 if(c.draftNews>0)add("news","Kiểm tra tin chưa công bố","Xem lại nội dung nháp hoặc đang ẩn.","content",c.draftNews);
 if(s!=="completed"&&c.regulations===0)add("rules","Bổ sung điều lệ","Giải chưa có mục điều lệ.","content");
 return tasks;
}

const actions={
  "tournament.create": "Tạo giải đấu",
  "tournament.edit": "Sửa thông tin giải",
  "tournament.open_registration": "Mở đăng ký",
  "tournament.publish": "Công bố giải",
  "tournament.unpublish": "Ẩn giải",
  "tournament.start": "Bắt đầu giải",
  "tournament.mark_demo": "Đánh dấu minh họa",
  "tournament.registration_enable": "Bật đăng ký trực tuyến",
  "tournament.registration_disable": "Tắt đăng ký trực tuyến",
  "roster.public_register": "Gửi đăng ký trực tuyến",
  "roster.team_create": "Thêm đội bóng",
  "roster.team_edit": "Sửa đội bóng",
  "roster.team_status": "Đổi trạng thái đội",
  "roster.group_create": "Tạo bảng đấu",
  "roster.group_remove": "Xóa bảng đấu",
  "roster.group_draw": "Bốc thăm chia bảng",
  "staff.create": "Tạo tài khoản nhân sự",
  "staff.assign": "Phân công nhân sự",
  "staff.unassign": "Thu hồi phân công",
  "staff.submit_report": "Trọng tài gửi biên bản",
  "staff.approve_report": "Duyệt biên bản",
  "staff.reject_report": "Trả lại biên bản",
  "staff.save_lineup": "Lưu đội hình trận",
  "roster.player_create": "Thêm cầu thủ",
  "roster.player_edit": "Sửa cầu thủ",
  "roster.player_remove": "Xóa cầu thủ",
  "competition.generate": "Sinh lịch thi đấu",
  "competition.reset": "Xóa lịch chưa đấu",
  "competition.advance": "Lập vòng tiếp theo",
  "competition.reschedule": "Đổi lịch trận",
  "competition.result": "Cập nhật kết quả",
  "competition.complete": "Kết thúc giải",
  "content.news_create": "Tạo tin tức",
  "content.news_edit": "Sửa tin tức",
  "content.news_publish": "Công bố tin",
  "content.news_unpublish": "Ẩn tin",
  "content.news_remove": "Xóa tin",
  "content.rule_create": "Tạo điều lệ",
  "content.rule_edit": "Sửa điều lệ",
  "content.rule_remove": "Xóa điều lệ",
  "media.upload": "Tải ảnh lên",
  "awards.confirm": "Xác nhận giải thưởng mùa giải",
  "user.create": "Tạo tài khoản BTC",
  "user.assign": "Phân công BTC",
  "user.unassign": "Thu hồi phân công"
};
export function activityLabel(action){return Object.hasOwn(actions,action)?actions[action]:"Cập nhật hệ thống";}
