export async function compactImage(file){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("Chọn JPG, PNG hoặc WebP tối đa 8 MB.");
 const im=await createImageBitmap(file);
 try{
 const scale=Math.min(1,960/Math.max(im.width,im.height)),c=document.createElement("canvas");
 c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
 const ctx=c.getContext("2d");if(!ctx)throw Error("Không thể xử lý ảnh trên trình duyệt này.");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
 for(const q of [.85,.65,.45,.25]){const data=c.toDataURL("image/jpeg",q).split(",")[1];if(data&&data.length<=245760)return data;}
 throw Error("Không thể nén ảnh dưới 180 KB.");
 }finally{im.close();}
}
