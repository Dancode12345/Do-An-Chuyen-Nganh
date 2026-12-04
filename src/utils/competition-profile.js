// Shared public metadata and strict server-side normalization. No personal data.
export const TYPES=[
  {
    "id": "football_3",
    "label": "Bóng đá sân 3",
    "side": 3
  },
  {
    "id": "football_4",
    "label": "Bóng đá sân 4",
    "side": 4
  },
  {
    "id": "football_5",
    "label": "Bóng đá sân 5",
    "side": 5
  },
  {
    "id": "football_6",
    "label": "Bóng đá sân 6",
    "side": 6
  },
  {
    "id": "football_7",
    "label": "Bóng đá sân 7",
    "side": 7
  },
  {
    "id": "football_8",
    "label": "Bóng đá sân 8",
    "side": 8
  },
  {
    "id": "football_9",
    "label": "Bóng đá sân 9",
    "side": 9
  },
  {
    "id": "football_10",
    "label": "Bóng đá sân 10",
    "side": 10
  },
  {
    "id": "football_11",
    "label": "Bóng đá sân 11",
    "side": 11
  },
  {
    "id": "futsal",
    "label": "Futsal (bóng đá trong nhà)",
    "side": 5
  },
  {
    "id": "beach",
    "label": "Bóng đá bãi biển",
    "side": 5
  },
  {
    "id": "walking",
    "label": "Bóng đá đi bộ",
    "side": null
  },
  {
    "id": "blind",
    "label": "Bóng đá người khiếm thị",
    "side": 5
  },
  {
    "id": "partially_sighted",
    "label": "Futsal người thị lực hạn chế",
    "side": 5
  },
  {
    "id": "amputee",
    "label": "Bóng đá người khuyết chi",
    "side": null
  },
  {
    "id": "powerchair",
    "label": "Bóng đá xe lăn điện",
    "side": null
  },
  {
    "id": "custom",
    "label": "Loại hình khác",
    "side": null
  }
];
export const AGES={"open":"Không giới hạn tuổi","under":"Giải U (dưới độ tuổi)","over":"Lão tướng / từ độ tuổi"};
export const AUDIENCES={"open":"Mọi đối tượng","tn_hs_sv":"Thanh niên – Học sinh – Sinh viên","youth":"Thanh thiếu niên","primary":"Tiểu học","secondary":"THCS","highschool":"THPT","student":"Sinh viên","club":"Câu lạc bộ","company":"Cơ quan / doanh nghiệp","community":"Địa phương / phong trào","custom":"Đối tượng khác"};
export const DIVISIONS={"open":"Không quy định","male":"Nam","female":"Nữ","mixed":"Hỗn hợp"};
export const MAX_ROSTER=32;
function cleanText(value,max,label){
 if(typeof value!=="string"||!value.trim()||value.trim().length>max||/[\x00-\x1f\x7f]/.test(value))throw Error(label+" không hợp lệ.");
 return value.trim();
}

function numberField(value,min,max,label){
 const n=typeof value==="number"?value:typeof value==="string"&&/^\d{1,3}$/.test(value.trim())?Number(value.trim()):NaN;
 if(!Number.isInteger(n)||n<min||n>max)throw Error(label+" phải từ "+min+" đến "+max+".");
 return n;
}

export function normalizeCompetitionProfile(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Cấu hình loại hình giải không hợp lệ.");
 const preset=TYPES.find(t=>t.id===raw.type);
 if(!preset)throw Error("Chọn loại hình bóng đá hợp lệ.");
 const customType=preset.id==="custom"?cleanText(raw.customType,80,"Tên loại hình"):"";
 const playersPerSide=numberField(raw.playersPerSide,2,11,"Số cầu thủ mỗi đội trên sân");
 if(preset.side!==null&&playersPerSide!==preset.side)throw Error("Số cầu thủ trên sân không khớp loại hình đã chọn.");
 const ageCategory=raw.ageCategory??"open",audience=raw.audience??"open",division=raw.division??"open";
 if(!Object.hasOwn(AGES,ageCategory)||!Object.hasOwn(AUDIENCES,audience)||!Object.hasOwn(DIVISIONS,division))throw Error("Độ tuổi, đối tượng hoặc hạng mục không hợp lệ.");
 const ageLimit=ageCategory==="open"?null:numberField(raw.ageLimit,3,99,"Độ tuổi");
 const customAudience=audience==="custom"?cleanText(raw.customAudience,80,"Tên đối tượng"):"";
 const rosterLimit=numberField(raw.rosterLimit,playersPerSide,MAX_ROSTER,"Giới hạn đăng ký cầu thủ");
 return {type:preset.id,customType,playersPerSide,ageCategory,ageLimit,audience,customAudience,division,rosterLimit};
}

export function readCompetitionProfile(raw){
 try{return normalizeCompetitionProfile(raw);}catch{return null;}
}

export function competitionProfileLabels(raw){
 const p=readCompetitionProfile(raw);if(!p)return [];
 const preset=TYPES.find(t=>t.id===p.type);
 const labels=[p.type==="custom"?p.customType:preset.label];
 if(p.ageCategory==="under")labels.push("U"+p.ageLimit);
 if(p.ageCategory==="over")labels.push(p.ageLimit+"+");
 if(p.division!=="open")labels.push(DIVISIONS[p.division]);
 if(p.audience!=="open")labels.push(p.audience==="custom"?p.customAudience:AUDIENCES[p.audience]);
 return labels;
}

export function competitionProfileText(raw){return competitionProfileLabels(raw).join(" · ");}

export function rosterLimitFor(raw){return readCompetitionProfile(raw)?.rosterLimit??MAX_ROSTER;}

export function sameCompetitionProfile(a,b){return JSON.stringify(readCompetitionProfile(a))===JSON.stringify(readCompetitionProfile(b));}

export function defaultCompetitionProfile(){return {type:"",customType:"",playersPerSide:"",ageCategory:"open",ageLimit:"",audience:"open",customAudience:"",division:"open",rosterLimit:MAX_ROSTER};}
