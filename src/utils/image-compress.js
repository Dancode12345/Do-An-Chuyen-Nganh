import {PLAYER_PHOTO_MAX_BASE64} from "./player-photo-limits.js";
async function compress(file,maxSide,maxBase64){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("Chọn JPG, PNG hoặc WebP tối đa 8 MB.");
 const im=await createImageBitmap(file);
 try{
  const c=document.createElement("canvas"),ctx=c.getContext("2d");
  if(!ctx)throw Error("Không thể xử lý ảnh trên trình duyệt này.");
  const sizes=maxSide===480?[480,360,240]:[maxSide];
  for(const side of sizes){
   const scale=Math.min(1,side/Math.max(im.width,im.height));
   c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
   ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
   for(const q of [.85,.65,.45,.25]){const data=c.toDataURL("image/jpeg",q).split(",")[1];if(data&&data.length<=maxBase64)return data;}
  }
  throw Error("Không thể nén ảnh dưới "+(maxBase64===PLAYER_PHOTO_MAX_BASE64?"60":"180")+" KB.");
 }finally{im.close();}
}
export function compactImage(file){return compress(file,960,245760);}
export function compactPlayerImage(file){return compress(file,480,PLAYER_PHOTO_MAX_BASE64);}
