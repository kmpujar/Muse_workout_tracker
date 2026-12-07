import { getWeekPlan, phaseForWeek, isDeloadWeek, type DayPlan } from "../client/src/program";
function summary(p: DayPlan){
  let strengthSets=0, checkItems=0, plyoContacts=0;
  for(const b of p.blocks){
    if(b.kind==="superset"){
      strengthSets += b.rounds * b.slots.length;
      const all=[...(b.headItems??[]),...b.slots,...(b.tailItems??[])];
      for(const s of all){ const m=s.prescription.match(/(\d+)\s*×\s*(\d+)/); if(/pogo|hop|jump|bound|stick|step-off/i.test(s.name) && m) plyoContacts += Number(m[1])*Number(m[2]); }
    } else checkItems += b.items.length;
  }
  return {strengthSets, checkItems, plyoContacts};
}
for(const v of [1,2] as const){
  console.log(`=== VERSION ${v} ===`);
  for(let w=1; w<=12; w++){
    const plans=getWeekPlan(w,1,12,v);
    const tot=plans.reduce((a,p)=>{const s=summary(p); return {s:a.s+s.strengthSets, c:a.c+s.checkItems, p:a.p+s.plyoContacts};},{s:0,c:0,p:0});
    console.log(`W${w} ${phaseForWeek(w,1,12).name} deload=${isDeloadWeek(w,12)} totalStrengthSets=${tot.s} checkItems=${tot.c} plyoContacts=${tot.p}`);
    for(const p of plans){ const s=summary(p); console.log(`  [${p.dayIndex}] ${p.title} | focus=${p.focus} | blocks=${p.blocks.map(b=>`${b.kind}:${b.title}`).join(" / ")} | strSets=${s.strengthSets} checks=${s.checkItems} plyo=${s.plyoContacts}`); }
  }
}
// 16/20 week spot checks
for(const bl of [16,20] as const){
  console.log(`=== blockLength ${bl} ===`);
  for(const w of [1,4,8,12,14,15,16,17,18,19,20]){
    if(w>bl) continue;
    const plans=getWeekPlan(w,1,bl,2);
    const tue=plans[1]; console.log(`W${w} ${phaseForWeek(w,1,bl).name} deload=${isDeloadWeek(w,bl)} Tue=${tue?.title} focus=${tue?.focus}`);
  }
}
// cycle 2
for(const w of [1,2,4,10]){
  const plans=getWeekPlan(w,2,12,2);
  console.log(`cycle2 W${w} ${phaseForWeek(w,2,12).name} Mon sets=${summary(plans[0]!).strengthSets} Tue=${plans[1]?.title}`);
}

// ---------- coherence assertions (fail the run if any breaks) ----------
// These encode the audit fixes: a deload must not add work, the taper
// must actually taper, the test must not be a distance spike, test-week
// legs stay light, run days carry no conditioning finisher, the knee
// block stays a prehab block, and every day explains itself.
const failures: string[] = [];
const check = (ok: boolean, msg: string) => {
  if (!ok) failures.push(msg);
};
const weekTotals = (v: 1 | 2, w: number) => {
  const plans = getWeekPlan(w, 1, 12, v);
  return plans.reduce(
    (a, p) => {
      const s = summary(p);
      return { s: a.s + s.strengthSets, c: a.c + s.checkItems };
    },
    { s: 0, c: 0 },
  );
};
const tueMiles = (v: 1 | 2, w: number) => {
  const tue = getWeekPlan(w, 1, 12, v)[1]!;
  const run = tue.blocks.flatMap((b) => (b.kind === "superset" ? b.slots : [])).find((s) => s.kind === "run");
  const m = run?.prescription.match(/([\d.]+) miles/);
  return m ? Number(m[1]) : NaN;
};
for (const v of [1, 2] as const) {
  const build = weekTotals(v, 5).s; // Build reference week
  for (const w of [4, 8]) {
    const deload = weekTotals(v, w);
    const prior = weekTotals(v, w - 1);
    check(deload.c <= prior.c, `v${v} W${w} deload checklist items rose (${prior.c} -> ${deload.c})`);
    check(deload.s <= prior.s * 0.6, `v${v} W${w} deload strength sets not cut ~40%+ (${prior.s} -> ${deload.s})`);
  }
  for (const w of [11, 12]) {
    const taper = weekTotals(v, w).s;
    const cut = (build - taper) / build;
    check(cut >= 0.2 && cut <= 0.4, `v${v} W${w} taper cut ${Math.round(cut * 100)}% vs Build (want 20-40%)`);
  }
  const jump = (tueMiles(v, 10) - tueMiles(v, 9)) / tueMiles(v, 9);
  check(jump <= 0.15, `v${v} long-run jump W9->test is ${Math.round(jump * 100)}% (want <=15%)`);
  const test = getWeekPlan(10, 1, 12, v);
  for (const di of [2, 4]) {
    const a = test[di]!.blocks.find((b) => b.kind === "superset");
    check(a?.rounds === 2, `v${v} test-week day ${di} Block A rounds=${a?.rounds} (want 2)`);
    check(!test[di]!.blocks.some((b) => b.id.endsWith("-cond")), `v${v} test-week day ${di} still has a conditioning finisher`);
  }
  for (let w = 1; w <= 12; w++) {
    const plans = getWeekPlan(w, 1, 12, v);
    for (const p of plans) {
      check(!!p.why && p.why.length > 40, `v${v} W${w} day ${p.dayIndex} has no why line`);
      if (p.dayIndex === 1 || p.dayIndex === 3) {
        check(!p.blocks.some((b) => b.id.endsWith("-cond")), `v${v} W${w} run day has a conditioning finisher`);
      }
      const knee = p.blocks.find((b) => b.id.endsWith("-knee"));
      if (knee && knee.kind === "checklist") {
        const cap = isDeloadWeek(w, 12) || w >= 11 ? 2 : w <= 3 ? 2 : 3;
        check(knee.items.length <= cap, `v${v} W${w} day ${p.dayIndex} knee block has ${knee.items.length} items (cap ${cap})`);
      }
      const warmup = p.blocks.find((b) => b.id === "mobility");
      if (warmup && warmup.kind === "checklist") {
        check(
          !warmup.items.some((i) => i.name === "Overhead triceps stretch"),
          `v${v} W${w} day ${p.dayIndex} warm-up still has a static triceps stretch`,
        );
      }
    }
  }
}
if (failures.length > 0) {
  console.error(`\nAUDIT FAILURES (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("\nAUDIT OK: deload/taper/test-week/long-run/knee/why checks all pass (v1 + v2).");
