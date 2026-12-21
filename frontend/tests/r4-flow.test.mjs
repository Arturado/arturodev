import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { categories, commonQuestions, initialState, progressState, reduceFlow, visibleSteps, validateStep, validateAll, applicableAnswers, summary, budgetCatalog, budgetRanges } from '../src/components/contact-r4/flow.ts';
const choose = id => reduceFlow(initialState, { type: 'chooseCategory', id });
const answer = (state,id,value) => reduceFlow(state,{type:'setAnswer',id,value});
for (const [id,count] of [['online_store',4],['integration_automation',4],['custom_software',4],['audit_modernization',4],['other_need',3]]) test(`${id}: approved bilingual questions`, () => {
 const category=categories.find(c=>c.id===id); assert.equal(category.questions.length,count);
 assert.ok(category.label.es&&category.label.en&&category.intro.es&&category.intro.en);
 for(const q of category.questions){assert.ok(q.id&&q.label.es&&q.label.en);for(const o of q.options??[])assert.ok(o.id&&o.label.es&&o.label.en)}
});
test('19 unique category questions, stable option IDs, and four common questions',()=>{
 const questions=[...categories.flatMap(c=>c.questions),...commonQuestions];assert.equal(questions.length,23);assert.equal(new Set(questions.map(q=>q.id)).size,23);
 for(const q of questions)assert.equal(new Set(q.options?.map(o=>o.id)??[]).size,q.options?.length??0);
});
test('progress begins after category selection and reflects conditional steps',()=>{
 assert.equal(progressState(initialState),null);
 let s=choose('online_store');assert.deepEqual(progressState(s),{current:1,total:8});
 s=answer(s,'store_goal','migrate');assert.deepEqual(progressState(s),{current:1,total:9});
 s=answer(choose('audit_modernization'),'audit_urgency','down');
 s=reduceFlow(s,{type:'chooseUrgency',mode:'fast'});
 assert.equal(progressState(s).total,7);
});
test('platform is conditional and stale answer is excluded',()=>{
 let s=answer(choose('online_store'),'store_goal','create');s=answer(s,'store_current_sales','social');assert.equal(visibleSteps(s).includes('store_platform'),false);
 s=answer(s,'store_goal','migrate');assert.equal(visibleSteps(s).includes('store_platform'),true);s=answer(s,'store_platform','magento');
 s=answer(s,'store_goal','create');assert.equal(visibleSteps(s).includes('store_platform'),false);assert.equal('store_platform' in applicableAnswers(s),false);assert.equal(summary(s,'en').some(r=>r.id==='store_platform'),false);
 s=answer(s,'store_current_sales','online_store');assert.equal(visibleSteps(s).includes('store_platform'),true);
});
test('system down supports fast and complete paths',()=>{
 let s=answer(choose('audit_modernization'),'audit_urgency','down');assert.ok(visibleSteps(s).includes('urgent_choice'));
 s=reduceFlow(s,{type:'chooseUrgency',mode:'fast'});assert.deepEqual(visibleSteps(s).slice(-3),['description','contact','review']);assert.equal(visibleSteps(s).includes('audit_outcomes'),false);
 s=reduceFlow(s,{type:'chooseUrgency',mode:'full'});assert.ok(visibleSteps(s).includes('audit_outcomes'));assert.ok(visibleSteps(s).includes('budget'));
});
test('single and multiple selection reject unknown or duplicate IDs',()=>{
 let s=answer(choose('integration_automation'),'integration_goal','connect_systems');assert.deepEqual(validateStep(s,'integration_goal'),[]);
 s=answer(s,'integration_goal','invented');assert.ok(validateStep(s,'integration_goal').length);
 s=answer(s,'integration_systems',['crm','external_api']);assert.deepEqual(validateStep(s,'integration_systems'),[]);
 s=answer(s,'integration_systems',['crm','crm']);assert.ok(validateStep(s,'integration_systems').length);
});
test('back and edit preserve answers; reset clears them',()=>{
 let s=choose('other_need');s=reduceFlow(s,{type:'next'});assert.deepEqual(s.errors,['required']);s=answer(s,'other_topic','consulting');s=reduceFlow(s,{type:'next'});assert.equal(s.stepId,'other_help');s=reduceFlow(s,{type:'back'});assert.equal(s.answers.other_topic,'consulting');s=reduceFlow(s,{type:'edit',id:'description'});assert.equal(s.stepId,'description');assert.deepEqual(reduceFlow(s,{type:'reset'}),initialState);
});
test('description, timeframe, contact and optional budget validation',()=>{
 let s=choose('custom_software');s=answer(s,'description','Short');assert.ok(validateStep(s,'description').length);s=answer(s,'description','A detailed project description.');assert.deepEqual(validateStep(s,'description'),[]);
 assert.ok(validateStep(s,'timeframe').length);s=answer(s,'timeframe','month');assert.deepEqual(validateStep(s,'timeframe'),[]);assert.deepEqual(validateStep(s,'budget'),[]);
 s=answer(s,'budget',{mode:'discuss'});assert.deepEqual(validateStep(s,'budget'),[]);s=answer(s,'budget',{mode:'range',currency:'USD',rangeId:'not-approved'});assert.ok(validateStep(s,'budget').length);
 s=answer(s,'budget',{mode:'range',currency:'USD',rangeId:'tier_1'});assert.deepEqual(validateStep(s,'budget'),[]);assert.match(summary(s,'es').find(row=>row.id==='budget').answer,/US\$500/);s=answer(s,'contact',{name:'Visitor',email:'visitor@example.invalid',country:'',phone:''});assert.deepEqual(validateStep(s,'contact'),[]);
});
test('approved budget catalog has independent CLP and USD scales in all five services',()=>{
 assert.deepEqual(Object.keys(budgetCatalog).sort(),categories.map(category=>category.id).sort());
 for(const values of Object.values(budgetCatalog)){assert.deepEqual(Object.keys(values).sort(),['CLP','USD']);assert.equal(values.CLP.length,5);assert.equal(values.USD.length,5);for(const range of [...values.CLP,...values.USD])assert.equal(range.status,'approved')}
 assert.ok(Object.values(budgetRanges).every(values=>values.CLP.length===5&&values.USD.length===5));
 assert.notStrictEqual(budgetCatalog.online_store.CLP,budgetCatalog.other_need.CLP);
 assert.equal(budgetCatalog.online_store.CLP[0].upper,500_000);assert.equal(budgetCatalog.online_store.USD[0].upper,500);
});
test('consent and simulated accept/fail/retry states',()=>{
 let s=choose('other_need');for(const [id,v] of Object.entries({other_topic:'web',other_help:'project',other_stage:'requirements',description:'A complete description of the project.',timeframe:'month'}))s=answer(s,id,v);
 s=answer(s,'contact',{name:'Visitor',email:'visitor@example.invalid',country:'',phone:''});assert.deepEqual(Object.keys(validateAll(s)),['review']);s=reduceFlow(s,{type:'submit'});assert.equal(s.status,'idle');
 s=reduceFlow(s,{type:'setConsent',value:true});s=reduceFlow(s,{type:'submit'});assert.equal(s.status,'submitting');assert.equal(reduceFlow(s,{type:'next'}).status,'submitting');s=reduceFlow(s,{type:'fail'});assert.equal(s.status,'error');s=reduceFlow(s,{type:'submit'});s=reduceFlow(s,{type:'accept'});assert.equal(s.status,'accepted');
});
test('preview route is branch-scoped and home activates R4 while S2 remains available',()=>{
 const page=readFileSync(new URL('../src/app/r4-preview/page.tsx',import.meta.url),'utf8');assert.match(page,/r4PreviewAllowed\(process\.env\)/);assert.match(page,/force-dynamic/);
 const home=readFileSync(new URL('../src/app/(public)/page.tsx',import.meta.url),'utf8');assert.match(home,/import ConversationDemo from/);assert.doesNotMatch(home,/import Contact from/);
 const legacy=readFileSync(new URL('../src/components/sections/Contact.tsx',import.meta.url),'utf8');assert.match(legacy,/fetch\("\/api\/contact"/);
});
