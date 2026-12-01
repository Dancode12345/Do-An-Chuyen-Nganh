import {useState} from "react";
import {UserRound} from "lucide-react";
import {safeMediaUrl} from "../utils/professional";
import {playerHref} from "../utils/player-profile";
import "../player-profile.css";

export function PlayerPortrait({player,large=false}){
 const url=safeMediaUrl(player.avatarUrl),[failed,setFailed]=useState("");
 return <span className={"pp-portrait"+(large?" pp-portrait-large":"")} aria-hidden="true">{url&&url!==failed?<img src={url} alt="" loading="lazy" decoding="async" onError={()=>setFailed(url)}/>:<UserRound size={large?54:17} strokeWidth={1.5}/>}</span>;
}
export default function PlayerLink({id,name,avatarUrl,portrait=false}){
 const href=playerHref(id),content=<>{portrait&&<PlayerPortrait player={{avatarUrl}}/>}<span>{name}</span></>;
 return href?<a className="pp-player-link" href={href} title={"Xem hồ sơ "+name}>{content}</a>:<span className="pp-player-name">{content}</span>;
}
