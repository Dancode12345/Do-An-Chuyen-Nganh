export function regulationSections(regulations){
 return regulations.map((rule,i)=>{
  const title=String(rule.title??"").trim();
  const match=title.match(/^((?:Điều|Chương|Mục|Phần|Khoản)\s+[0-9IVXLCDM]+[a-z]?)(?:\s*[.:\-–—]\s*|\s+|$)(.*)$/iu);
  return {...rule,title,index:i+1,anchor:"regulation-section-"+(i+1),heading:match?.[2]?.trim()||title,prefix:match?.[1]||null};
 });
}

export function splitRuleContent(value){
 // Preserve line breaks, numbering and every non-blank line; never interpret HTML/Markdown.
 return String(value??"").replace(/\r\n?/g,"\n").split(/\n[ \t]*\n+/).filter(block=>block.trim().length>0);
}

export function ruleDocumentState(tournament,count){
 const locked=["in_progress","completed"].includes(tournament.status);
 return {locked,demo:!!tournament.isDemo,label:!count?"Chưa có văn bản":tournament.isDemo?"Điều lệ minh họa":locked?"Điều lệ đã khóa":"Điều lệ giải đấu",note:!count?"Ban tổ chức chưa bổ sung nội dung.":tournament.isDemo?"Tài liệu thuộc giải minh họa, không thay thế điều lệ chính thức.":locked?"Nội dung đã khóa chỉnh sửa theo vòng đời giải đấu.":"Ban tổ chức có thể cập nhật nội dung trước khi giải bắt đầu."};
}
