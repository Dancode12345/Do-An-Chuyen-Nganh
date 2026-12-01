import test from "node:test";
import assert from "node:assert/strict";
import { activeSection,routeTitle,statusText,canonicalRoute,isMatchCenterRoute } from "../src/utils/navigation.js";

test("Menu giữ trạng thái đúng khi xem trang chi tiết",()=>{
 assert.equal(activeSection("/teams/team1"),"/teams");
 assert.equal(activeSection("/match/m1"),"/match-center");
 assert.equal(activeSection("/news/n1"),"/news");
 assert.equal(activeSection("/admin"),"/admin");
});
test("Đường dẫn sai không được coi là trang chủ",()=>{
 for(const path of ["/not-found","/teams/","/match/a/b","/newsroom"])assert.equal(activeSection(path),null);
 assert.equal(activeSection("/"),"/");
 assert.equal(routeTitle("/match/m1"),"Giải đấu");
 assert.equal(routeTitle("/invalid"),"Không tìm thấy trang");
});
test("Nhãn trạng thái giải đấu sử dụng tiếng Việt",()=>{
 assert.equal(statusText("registration"),"Mở đăng ký");
 assert.equal(statusText("completed"),"Đã kết thúc");
 assert.equal(statusText("unknown"),"Chưa xác định");
});

test("Đường dẫn ghi bàn cũ chuyển về trang thống kê duy nhất",()=>{
 assert.equal(canonicalRoute("/match-center/scorers"),"/stats");
 assert.equal(activeSection("/match-center/scorers"),"/stats");
 assert.equal(routeTitle("/match-center/scorers"),"Thống kê");
 assert.equal(isMatchCenterRoute("/match-center/scorers"),false);
 assert.equal(canonicalRoute("/match-center/standings"),"/match-center/standings");
});
