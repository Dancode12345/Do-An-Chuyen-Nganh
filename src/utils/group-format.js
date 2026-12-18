// The configured tournament capacity is at most 32 teams.
export const groupLimit = capacity => Math.min(16, Math.floor((capacity ?? 32) / 2));

export function groupPlan(count, total) {
  if (!Number.isInteger(count) || count < 2 || count > 16) return null;
  const sizes = Array.from({length:count}, (_,i) => Math.floor(total/count) + Number(i < total%count));
  const slots = 2 ** (Math.floor(Math.log2(count))+1);
  const round = {4:"bán kết",8:"tứ kết",16:"vòng 16 đội",32:"vòng 32 đội"}[slots];
  const runners = slots-count;
  const rule = runners===count ? "Nhất và nhì mỗi bảng" : count+" đội nhất và "+runners+" đội nhì tốt nhất";
  return {sizes, runners, matches:sizes.reduce((n,s)=>n+s*(s-1)/2,0), rule:rule+" vào "+round+"."};
}

// Compare exact ratios instead of rounded decimals when group sizes differ.
export function compareRunners(a,b) {
  for (const field of ["points","goalDifference","goalsFor"]) {
    const difference = b[field]*a.played - a[field]*b.played;
    if (difference) return difference;
  }
  return 0;
}

export function runnerCut(groups,rows) {
  const plan=groupPlan(groups.length,rows.length);
  if (!plan) return null;
  const runners=groups.map(g=>rows.filter(r=>r.group===g.code)[1]);
  if (runners.some(r=>!r?.played)) return null;
  runners.sort(compareRunners);
  const boundary=runners[plan.runners-1];
  const qualified=runners.slice(0,plan.runners);
  if (plan.runners===groups.length || compareRunners(boundary,runners[plan.runners])!==0)
    return {qualified,tied:[],needed:0};
  const safe=runners.filter(r=>compareRunners(r,boundary)<0);
  return {qualified:safe,tied:runners.filter(r=>compareRunners(r,boundary)===0),needed:plan.runners-safe.length};
}
