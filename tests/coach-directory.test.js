import test from "node:test";
import assert from "node:assert/strict";
import {registrationState,searchKey,visibleCoachTournaments} from "../src/utils/coach-directory.js";

const tournament={status:"registration",is_published:true,registration_online:true,registered_teams:1,max_teams:8};

test("Giải 1/8 còn 7 suất, có lịch thì khóa đăng ký dù còn suất",()=>{
  const state=registrationState(tournament);
  assert.equal(state.category,"open");
  assert.equal(state.left,7);
  assert.equal(registrationState({...tournament,has_schedule:true}).label,"Đã lập lịch");
});

test("Không đăng ký lại khi đã có đội, kể cả giải chưa đủ suất",()=>{
  assert.equal(registrationState({...tournament,has_team:true}).category,"mine");
});

test("Không mở biểu mẫu khi giải ẩn, minh họa, đủ đội, đóng hoặc đã diễn ra",()=>{
  for(const change of [{is_published:false},{is_demo:true},{registered_teams:8},{registration_online:false},{status:"draft"},{status:"in_progress"},{status:"completed"},{has_schedule:true}])
    assert.equal(registrationState({...tournament,...change}).category,"closed");
});

test("Tìm tên giải và địa điểm không cần dấu",()=>{
  assert.equal(searchKey("  Giải Đấu Khánh Hòa "),"giai dau khanh hoa");
});

test("Danh sách 6 giải chỉ còn 3 giải mở và 1 giải đã tham gia",()=>{
  const rows = [
    {}, {}, {}, {status:"in_progress"}, {status:"completed",has_team:true}, {status:"completed"}
  ].map((changes,id)=>({...tournament,id,...changes}));
  assert.deepEqual(visibleCoachTournaments(rows).map(t=>t.id),[0,1,2,4]);
});

test("Giải đóng chỉ hiển thị với HLV có đội và không lặp giải đang mở",()=>{
  for(const changes of [{registered_teams:8},{has_schedule:true},{registration_online:false},{status:"in_progress"}]){
    const closed={...tournament,...changes};
    const mine={...closed,has_team:true};
    assert.deepEqual(visibleCoachTournaments([closed,mine]),[mine]);
  }
  const mine={...tournament,has_team:true};
  assert.deepEqual(visibleCoachTournaments([mine,{...mine,is_published:false},{...mine,is_demo:true}]),[mine]);
});
