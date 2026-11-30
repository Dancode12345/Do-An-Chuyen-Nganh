import { Download } from "lucide-react";
import { csvText } from "../utils/team-profile";
export default function ExportButton({rows,name,label="Xuất CSV"}){
 function download(){
  const url=URL.createObjectURL(new Blob([csvText(rows)],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name+".csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <button type="button" className="site-button site-button-secondary" onClick={download} disabled={!rows||rows.length<2}><Download size={16}/>{label}</button>;
}
