import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {mergeResults} from '../public/spielplan-model.js';
const fixture=()=>({teams:[{matches:[{id:'123',date:'2026-11-21',team1:'VfB Malchow',team2:'Gäste',result:null}]}]});
const ticker=(state={finished:true,setPoints:{team1:3,team2:1}})=>({matchDays:[{matches:[{id:'uuid',date:Date.parse('2026-11-21T10:00:00+01:00'),teamDescription1:'VfB Malchow',teamDescription2:'Gäste'}]}],matchStates:{uuid:state}});
test('Endstände werden dauerhaft zugeordnet und wiederholte Abrufe ändern nichts',()=>{const s=fixture();assert.equal(mergeResults(s,ticker(),'2026-11-21'),1);assert.equal(s.teams[0].matches[0].result.team1,3);assert.equal(mergeResults(s,ticker()),0);});
test('Laufende Spiele und unvollständige Endstände werden nicht als Ergebnis gespeichert',()=>{for(const state of [{started:true,setPoints:{team1:2,team2:1}},{finished:true},{finished:true,setPoints:{team1:0,team2:0}}])assert.equal(mergeResults(fixture(),ticker(state)),0);});
test('Abweichendes Datum oder vertauschte Teams überschreiben kein Spiel',()=>{for(const key of ['date','team1']){const s=fixture();s.teams[0].matches[0][key]='anders';assert.equal(mergeResults(s,ticker()),0);}});
test('Korrigierter Endstand ersetzt vorhandenes Ergebnis',()=>{const s=fixture();mergeResults(s,ticker());assert.equal(mergeResults(s,ticker({finalized:true,setPoints:{team1:1,team2:3}})),1);assert.equal(s.teams[0].matches[0].result.team2,3);});
test('Spielplan enthält VfB-Spiele, das Landesligapokalfinale und bestätigte Jugendtermine',()=>{
 const d=JSON.parse(readFileSync(new URL('../public/spielplan.json',import.meta.url),'utf8'));
 assert.equal(d.teams.length,7);
 for(const team of d.teams.slice(0,3)){
  const tournaments=team.matches.filter(match=>match.showOnHome);
  if(team.id==='maenner'){
   assert.equal(tournaments.length,1);
   const [final]=tournaments;
   assert.equal(final.date,'2026-12-13');
   assert.equal(final.venue,'Ribnitz-Damgarten');
   assert.equal(final.team1,undefined);
   assert.equal(final.time,undefined);
  }else assert.equal(tournaments.length,0);
  for(const match of team.matches.filter(match=>!match.showOnHome))assert.ok([match.team1,match.team2].includes(team.name));
 }
 for(const team of d.teams.filter(team=>team.id.startsWith('u16')))assert.equal(team.matches.at(-1).date,'2027-01-30');
});
test('Siegermarkierung nur bei beendeten Spielen und beim tatsächlichen Sieger',()=>{const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8').split("$('#refresh').onclick=load;")[0];const ctx=vm.createContext({document:{querySelector:()=>({})},URLSearchParams,Intl,location:{search:''}});vm.runInContext(src,ctx);vm.runInContext("data={matchStates:{test:{finished:true,setPoints:{team1:0,team2:3}}}};",ctx);assert.equal(vm.runInContext("winner({id:'test',teamDescription1:'Heim',teamDescription2:'Gast'},'Gast')",ctx),true);assert.equal(vm.runInContext("winner({id:'test',teamDescription1:'Heim',teamDescription2:'Gast'},'Heim')",ctx),false);vm.runInContext('data.matchStates.test.finished=false;data.matchStates.test.started=true',ctx);assert.equal(vm.runInContext("winner({id:'test',teamDescription1:'Heim',teamDescription2:'Gast'},'Gast')",ctx),false);});
import {availableTickers} from '../public/spielplan-model.js';
test('Ticker-Verlinkung ist bereits vor Spielbeginn verfügbar',()=>{const s=fixture();assert.deepEqual(availableTickers(s,ticker({started:false})),{'123':{id:'uuid',status:'upcoming'}});});
test('Ticker-Verlinkung erkennt laufende und beendete Spiele',()=>{assert.equal(availableTickers(fixture(),ticker({started:true}))['123'].status,'live');assert.equal(availableTickers(fixture(),ticker())['123'].status,'done');});
test('Entfernte oder fremde Ticker erhalten keinen Spielplan-Link',()=>{assert.deepEqual(availableTickers(fixture(),{matchDays:[]}),{});const s=fixture();s.teams[0].matches[0].team2='Andere';assert.deepEqual(availableTickers(s,ticker()),{});});
import {renderTournaments} from '../public/tournaments.js';
test('U16-Turniere enthalten alle 17 Vereins-Spiele und den ergänzten 8. Platz',()=>{const d=JSON.parse(readFileSync(new URL('../public/spielplan.json',import.meta.url),'utf8'));const youth=d.teams.filter(t=>t.tournaments);assert.equal(youth.flatMap(t=>t.tournaments).flatMap(t=>t.games).length,17);assert.equal(youth[0].tournaments[1].placement,'8. Platz');const html=renderTournaments(youth[0].tournaments);assert.match(html,/Turniertag in Malchow/);assert.match(html,/row-score/);assert.doesNotMatch(html,/Unser Heimturnier|Gestaltungsvorschau/);});
test('Aufgeklappte Turniertage bleiben beim Aktualisieren erhalten',()=>{const d=JSON.parse(readFileSync(new URL('../public/spielplan.json',import.meta.url),'utf8'));const html=renderTournaments(d.teams.find(t=>t.id==='u16-m').tournaments,new Set(['10.10.2026']));assert.match(html,/open data-date="10.10.2026"/);assert.doesNotMatch(html,/open data-date="06.09.2026"/);});
