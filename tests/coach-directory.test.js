import test from "node:test";
import assert from "node:assert/strict";
import {registrationState,searchKey} from "../src/utils/coach-directory.js";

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
