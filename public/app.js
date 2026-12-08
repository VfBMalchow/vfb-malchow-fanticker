const $=s=>document.querySelector(s),ours=n=>/^VfB\s+Malchow(?:\s|$)/i.test(n||''),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=(v,o)=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',...o}).format(new Date(v));
let data=null,matches=[],busy=false,lastUpdate=null;
function teamLogo(m,n){const key=n===m.teamDescription1?'team1':'team2',ref=m[key],id=typeof ref==='object'?ref?.id:ref,team=data.matchSeries?.[m.matchSeries]?.teams?.find(t=>t.id===id),url=team?.logoImage200||(typeof ref==='object'?ref?.logoImage200:null);return url?'/api/logo?url='+encodeURIComponent(url):(ours(n)?'team-3446eead-84fc-4265-afc6-fe3a1b785629.jpg':null)}
function logo(m,n){const src=teamLogo(m,n);return src?'<img class="teamlogo" src="'+esc(src)+'" alt="'+esc(n)+'">':'<div class="teamlogo initial" aria-hidden="true">'+esc(n.split(' ').map(x=>x[0]).slice(0,3).join(''))+'</div>'}
const matchId=()=>new URLSearchParams(location.search).get('match'),own=m=>ours(m.teamDescription1)?m.teamDescription1:m.teamDescription2;
function state(m){const s=data.matchStates?.[m.id]||{};return s.finished||s.finalized?'done':s.started?'live':'upcoming'}
const badge=st=>`<span class="badge ${st==='live'?'live':''}">${st==='live'?'● LIVE':st==='done'?'BEENDET':'ANSTEHEND'}</span>`;
function updateConnection(){ $('#connection').textContent=(data?.stale?'Gespeicherte Termine · Live-Daten nicht erreichbar':'● Aktuell · Auto-Update alle 15 Sek.')+(lastUpdate?' · '+fmt(lastUpdate,{hour:'2-digit',minute:'2-digit'}):'');}
function winner(m,n){const s=data.matchStates?.[m.id]||{},a=s.setPoints?.team1,b=s.setPoints?.team2;return state(m)==='done'&&Number.isFinite(a)&&Number.isFinite(b)&&a!==b&&(n===m.teamDescription1?a>b:b>a)}
function listTeam(m,n){return `<span class="listteam ${winner(m,n)?'winner-team':''}">${logo(m,n)}${ours(n)?'<strong>'+esc(n)+'</strong>':esc(n)}${winner(m,n)?'<span class="winner-label">Sieger</span>':''}</span>`}
function render(){if(!data)return;const id=matchId();document.body.classList.toggle('match-detail',!!id);$('.title').hidden=!!id;$('#vmv-heading').hidden=!!id;$('#stadtliga-content').hidden=!!id;const next=matches.filter(m=>state(m)!=='done'&&!m.indefinitelyRescheduled).map(m=>state(m)==='live'?0:Math.max(Date.now(),Number(m.date))).filter(Number.isFinite);$('#vmv-block').dataset.next=next.length?Math.min(...next):'Infinity';document.dispatchEvent(new Event('home-order'));if(id){const m=matches.find(m=>m.id===id);$('#content').innerHTML=m?detail(m):'<a class="back" href="./">← Alle Spiele</a><div class="empty">Dieses Spiel ist im aktuellen Ticker-Zeitraum nicht mehr verfügbar.</div>';return}let html='';const groupKey=m=>JSON.stringify([own(m),m.matchSeries]);const groups=[...new Set(matches.map(groupKey))];for(const key of groups){const [name]=JSON.parse(key);const list=matches.filter(m=>groupKey(m)===key),league=data.matchSeries?.[list[0].matchSeries]?.name||'Volleyball';html+=`<section class="group"><h2>${esc(/^U16m\b/i.test(league)?name+' · U16m':name)}</h2><p class="league">${esc(league)}</p>`;let last='';for(const m of list){const day=fmt(m.date,{weekday:'long',day:'2-digit',month:'long'}),st=state(m),s=data.matchStates?.[m.id]||{};if(last!==day){html+=`<div class="day">${esc(day)}</div>`;last=day}html+=`<div class="match-entry"><a class="match" href="?match=${encodeURIComponent(m.id)}" aria-label="${esc(m.teamDescription1+' gegen '+m.teamDescription2+' – Ticker öffnen')}"><div class="time">${m.indefinitelyRescheduled?'Offen':fmt(m.date,{hour:'2-digit',minute:'2-digit'})}<small>${st==='upcoming'?'Uhr':esc(s.setPoints?.team1??'–')+' : '+esc(s.setPoints?.team2??'–')+' Sätze'}</small></div><div class="names">${listTeam(m,m.teamDescription1)}${listTeam(m,m.teamDescription2)}</div>${badge(st)}<span class="arrow" aria-hidden="true">›</span></a></div>`}html+='</section>'}$('#content').innerHTML=html||'<div class="empty">Im aktuellen VMV-Ticker sind keine Spiele des VfB Malchow angesetzt.<br>Schau zum nächsten Spieltag wieder vorbei.<br><a href="spielplan.html">Den aktuellen Spielplan findest du hier →</a></div>'}
function detail(m){const s=data.matchStates?.[m.id]||{},st=state(m),sets=s.matchSets||[],completedCount=Number(s.setPoints?.team1||0)+Number(s.setPoints?.team2||0),current=sets[completedCount],league=data.matchSeries?.[m.matchSeries]?.name||'Volleyball',completedSets=st==='live'?sets.slice(0,completedCount):sets;const team=n=>`<div>${logo(m,n)}<div class="teamname ${winner(m,n)?'winner-team':''}">${esc(n)}${winner(m,n)?'<span class="winner-label">Sieger</span>':''}</div></div>`;return `<a class="back" href="./">← Alle Spiele</a><article class="detail"><div class="detailhead"><span>${esc(league)}</span>${badge(st)}</div><div class="scoreboard"><p class="matchdate">${m.indefinitelyRescheduled?'Termin offen':fmt(m.date,{weekday:'long',day:'2-digit',month:'long',hour:'2-digit',minute:'2-digit'})+' Uhr'}</p><div class="scoregrid">${team(m.teamDescription1)}<div class="bigscore">${st==='upcoming'?'– : –':esc(s.setPoints?.team1??'–')+' : '+esc(s.setPoints?.team2??'–')}<small>Sätze</small></div>${team(m.teamDescription2)}</div>${st==='live'&&current?`<div class="points"><strong>${esc(current.setScore?.team1??'–')}</strong><span>Satz ${esc(current.setNumber??sets.length)}</span><strong>${esc(current.setScore?.team2??'–')}</strong></div>`:''}${st==='upcoming'?'<p class="waiting">Das Spiel hat noch nicht begonnen.<br>Hier erscheint der Live-Spielstand, sobald SAMS ihn meldet.</p>':st==='done'?'<p class="waiting">Spiel beendet · Endstand</p>':!current?'<p class="waiting">Warten auf den aktuellen Punktestand …</p>':''}</div><div class="setwrap"><h3>Satzübersicht</h3>${st==='upcoming'?'<div class="empty">Die Satzergebnisse erscheinen nach Spielbeginn.</div>':completedSets.length?`<div class="finished-sets">${completedSets.map((x,i)=>`<div class="finished-set"><strong>${esc(x.setScore?.team1??'–')}</strong><span>Satz ${esc(x.setNumber??i+1)}</span><strong>${esc(x.setScore?.team2??'–')}</strong></div>`).join('')}</div>`:'<div class="empty">Noch kein Satz abgeschlossen.</div>'}</div><div class="detailfoot">${ours(m.teamDescription1)?'Heimspiel':'Auswärtsspiel'}${m.delayPossible?' · Die Anfangszeit kann sich verschieben.':''}</div></article><div class="detailactions"><button id="shareMatch">Diesen Ticker teilen ↗</button><a class="overlay-button" href="overlay-setup.html?match=${encodeURIComponent(m.id)}">Stream-Overlay ↗</a></div>`}
async function load(){if(busy)return;busy=true;$('#refresh').disabled=true;try{const r=await fetch('/api/games',{signal:AbortSignal.timeout(14000)});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.matchDays))throw Error();data=d;matches=d.matchDays.flatMap(d=>d.matches||[]).filter(m=>ours(m.teamDescription1)||ours(m.teamDescription2)).sort((a,b)=>a.date-b.date);lastUpdate=d.fetchedAt?new Date(d.fetchedAt):Date.now();updateConnection();render()}catch(e){$('#connection').textContent=data?'Verbindung unterbrochen · letzter geladener Stand':'Datenquelle gerade nicht erreichbar';if(!data)$('#content').innerHTML='<div class="empty">Die Spieldaten konnten nicht geladen werden.<br>Bitte versuche es mit „Aktualisieren“ erneut.</div>'}finally{busy=false;$('#refresh').disabled=false}}
async function share(){const shareUrl=matchId()?location.origin+'/api/share?match='+encodeURIComponent(matchId()):location.href;const m=matches.find(m=>m.id===matchId()),title=m?m.teamDescription1+' – '+m.teamDescription2:'VfB Malchow · Live-Ticker';try{if(navigator.share)await navigator.share({title,text:title,url:shareUrl});else{await navigator.clipboard.writeText(shareUrl);$('#toast').textContent='Ticker-Link kopiert';$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',3000)}}catch(e){if(e.name!=='AbortError')prompt('Diesen Link kopieren:',shareUrl)}}
$('#refresh').onclick=load;$('#share').onclick=share;document.addEventListener('click',e=>{if(e.target.closest('#shareMatch'))share();const a=e.target.closest('a.match:not(.city-match),a.back');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();history.pushState({},'',a.href);render();window.scrollTo(0,0)}});window.onpopstate=render;load();setInterval(()=>{if(!document.hidden)load()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});

document.addEventListener('error',event=>{const img=event.target;if(!img.matches?.('img.teamlogo'))return;const fallback=document.createElement('div');fallback.className='teamlogo initial';fallback.setAttribute('aria-hidden','true');fallback.textContent=(img.alt||'').split(' ').map(x=>x[0]).slice(0,3).join('');img.replaceWith(fallback)},true);

const berlinDate = timestamp => new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(timestamp);
async function loadTournamentNotice() {
  try {
    const response = await fetch('spielplan.json');
    if (!response.ok) return;
    const schedule = await response.json();
    const team = schedule.teams.find(team => team.id === 'maenner');
    const tournaments = team.matches.filter(match => match.showOnHome);
    if (!tournaments.length) return;

    const notice = document.createElement('div');
    $('#content').before(notice);
    const update = () => {
      const now = Date.now();
      const today = berlinDate(now);
      const nextWeek = berlinDate(now + 7 * 86400000);
      const upcoming = tournaments.filter(tournament =>
        tournament.date >= today && tournament.date <= nextWeek &&
        !matches.some(match => /landesligapokal/i.test(data?.matchSeries?.[match.matchSeries]?.name || '') &&
          Number.isFinite(Number(match.date)) && berlinDate(Number(match.date)) === tournament.date)
      );
      notice.hidden = Boolean(matchId()) || !upcoming.length;
      notice.innerHTML = upcoming.map(tournament => {
        const date = fmt(tournament.date + 'T12:00:00Z', {weekday:'long', day:'numeric', month:'long'});
        return `<section class="group"><h2>${esc(tournament.round)}</h2><p class="league">${esc(team.name)} · ${esc(team.label)}</p><div class="day">${esc(date)} · ${esc(tournament.venue)}</div><p>Beginn und Paarungen noch offen. <a href="spielplan.html?team=maenner">Zum Spielplan →</a></p></section>`;
      }).join('');
    };
    update();
    document.addEventListener('home-order', update);
    window.addEventListener('popstate', update);
  } catch {
    // The SAMS ticker remains available when the static schedule cannot be loaded.
  }
}
loadTournamentNotice();
