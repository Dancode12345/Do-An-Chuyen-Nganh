import {TYPES,AGES,AUDIENCES,DIVISIONS,MAX_ROSTER,defaultCompetitionProfile} from "../utils/competition-profile";

const input="mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal disabled:bg-slate-100";
export default function CompetitionProfileFields({value,onChange,disabled=false,allowUnclassified=false}){
 const p=value||defaultCompetitionProfile(),preset=TYPES.find(t=>t.id===p.type);
 const field=(key,v)=>onChange({...p,[key]:v});
 const select=(label,key,options)=><label className="min-w-0 text-sm font-bold text-navypro">{label}<select className={input} value={p[key]} disabled={disabled} onChange={e=>field(key,e.target.value)}>{Object.entries(options).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
 function changeType(type){
  const next=TYPES.find(t=>t.id===type);
  if(!next){onChange(defaultCompetitionProfile());return;}
  onChange({...p,type,playersPerSide:next.side??(Number(p.playersPerSide)||5),rosterLimit:Math.max(Number(p.rosterLimit)||MAX_ROSTER,next.side??2)});
 }
 return <fieldset disabled={disabled} className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
  <legend className="px-1 text-sm font-extrabold text-navypro">Loại hình & điều kiện tham dự</legend>
  <p className="text-xs leading-5 text-slate-500">Loại sân, hạng mục độ tuổi và đối tượng độc lập với thể thức tính lịch. Giải cũ chưa phân loại có thể giữ nguyên; cấu hình đã có đội hoặc lịch sẽ được kiểm tra khi lưu.</p>
  <div className="mt-3 grid gap-3 md:grid-cols-2">
   <label className="text-sm font-bold text-navypro">Loại hình bóng đá *<select className={input} required={!allowUnclassified} value={p.type} onChange={e=>changeType(e.target.value)}><option value="">{allowUnclassified?"Chưa phân loại":"Chọn loại hình"}</option><optgroup label="Bóng đá sân cỏ">{TYPES.filter(t=>t.id.startsWith("football_")).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</optgroup><optgroup label="Các biến thể bóng đá">{TYPES.filter(t=>!t.id.startsWith("football_")).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</optgroup></select></label>
   {preset&&<>
    {p.type==="custom"&&<label className="text-sm font-bold text-navypro">Tên loại hình *<input required maxLength={80} className={input} value={p.customType} onChange={e=>field("customType",e.target.value)} placeholder="Ví dụ: bóng đá đường phố"/></label>}
    <label className="text-sm font-bold text-navypro">Số cầu thủ trên sân / đội<input className={input} type="number" min={2} max={11} step={1} required readOnly={preset.side!==null} value={p.playersPerSide} onChange={e=>field("playersPerSide",e.target.value)}/></label>
    {select("Nhóm độ tuổi","ageCategory",AGES)}
    {p.ageCategory!=="open"&&<label className="text-sm font-bold text-navypro">{p.ageCategory==="under"?"Mốc tuổi U":"Tuổi tối thiểu"} *<input type="number" min={3} max={99} step={1} required className={input} value={p.ageLimit??""} onChange={e=>field("ageLimit",e.target.value)} placeholder={p.ageCategory==="under"?"15":"35"}/></label>}
    {select("Hạng mục","division",DIVISIONS)}
    {select("Đối tượng tham gia","audience",AUDIENCES)}
    {p.audience==="custom"&&<label className="text-sm font-bold text-navypro">Tên đối tượng *<input required maxLength={80} className={input} value={p.customAudience} onChange={e=>field("customAudience",e.target.value)}/></label>}
    <label className="text-sm font-bold text-navypro">Tối đa cầu thủ đăng ký / đội<input required type="number" min={Number(p.playersPerSide)||2} max={MAX_ROSTER} step={1} className={input} value={p.rosterLimit} onChange={e=>field("rosterLimit",e.target.value)}/><span className="mt-1 block text-xs font-normal text-slate-500">BTC đặt giới hạn theo điều lệ (hệ thống hỗ trợ tối đa 32). Trước khai mạc phải đủ cầu thủ theo cấu hình.</span></label>
   </>}
  </div>
  {preset&&<p className="mt-3 text-xs leading-5 text-slate-500">Nhóm tuổi và hạng mục do BTC kiểm tra theo hồ sơ/điều lệ; chưa thu thập ngày sinh, chưa tự xác minh độ tuổi. Các biến thể chuyên biệt vẫn dùng thuật toán giải đấu chung.</p>}
 </fieldset>;
}
