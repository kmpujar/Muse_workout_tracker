import { getWeekPlan, type DayPlan } from "../client/src/program";
function dump(week:number, version:1|2=2){
  const plans=getWeekPlan(week,1,12,version);
  for(const p of plans){
    console.log(`\n== W${week} v${version} ${p.title} == focus: ${p.focus}`);
    for(const b of p.blocks){
      if(b.kind==="superset") console.log(`  SUPER ${b.title} rounds=${b.rounds} rest=${b.restNote}\n    head=${(b.headItems??[]).map(s=>`${s.name} ${s.prescription}`).join(" | ")}\n    slots=${b.slots.map(s=>`${s.name} ${s.prescription}`).join(" | ")}\n    tails=${(b.tailItems??[]).map(s=>`${s.name} ${s.prescription}`).join(" | ")}`);
      else console.log(`  CHECK ${b.title}${b.note?` — ${b.note}`:""}\n    ${b.items.map(s=>`${s.name} ${s.prescription}`).join(" | ")}`);
    }
  }
}
dump(1); dump(5); dump(4); dump(10);
