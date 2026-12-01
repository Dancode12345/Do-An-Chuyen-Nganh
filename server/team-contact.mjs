import {HttpError} from "./auth.mjs";
function clean(value,max,label){
 if(value==null)return "";
 if(typeof value!=="string"||value.trim().length>max||/[\x00-\x1f\x7f]/.test(value))throw new HttpError(400,label+" không hợp lệ.");
 return value.trim();
}
export function parseContact(body,{required=false}={}){
 const representative=clean(body.representative,100,"Người đại diện");
 const rawPhone=clean(body.phone,32,"Số điện thoại");
 const phone=rawPhone.replace(/[ .()-]/g,"");
 const email=clean(body.email,254,"Email");
 const affiliation=clean(body.affiliation,120,"Đơn vị");
 if(required&&!representative)throw new HttpError(400,"Vui lòng nhập tên người đại diện.");
 if((required||phone)&&!/^\+?[0-9]{8,15}$/.test(phone))throw new HttpError(400,"Số điện thoại phải có 8–15 chữ số, có thể bắt đầu bằng +.");
 if(email&&!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))throw new HttpError(400,"Email không hợp lệ.");
 return {representative,phone,email,affiliation};
}
