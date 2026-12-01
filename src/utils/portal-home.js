import {safeMediaUrl} from "./professional.js";
import {kickoffMs} from "./home.js";

export function scoreRailEntries(buckets,limit=8){
 const ordered=[...buckets.live.map(match=>({match,kind:"live"})),...buckets.upcoming.slice(0,4).map(match=>({match,kind:"upcoming"})),...buckets.recent.slice(0,4).map(match=>({match,kind:"recent"})),...buckets.upcoming.slice(4).map(match=>({match,kind:"upcoming"})),...buckets.recent.slice(4).map(match=>({match,kind:"recent"})),...buckets.pending.map(match=>({match,kind:"pending"}))];
 const seen=new Set();
 return ordered.filter(({match})=>{if(seen.has(match.id))return false;seen.add(match.id);return true;}).slice(0,limit);
}

export function editorialStories(news){
 return [...news].sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||""))||String(a.id).localeCompare(String(b.id))).slice(0,5);
}

export function portalHighlights(matches){
 return matches.filter(m=>m.status==="finished"&&safeMediaUrl(m.highlightVideo)).sort((a,b)=>(kickoffMs(b)??-Infinity)-(kickoffMs(a)??-Infinity)||String(a.id).localeCompare(String(b.id))).slice(0,3);
}
