const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const sampleQuestions = [
 {category:"VOCABULARY",text:"Which animal says “moo”?",emoji:"🐄",options:["Cow","Horse","Duck","Pig"],answer:"Cow"},
 {category:"VOCABULARY",text:"Which animal can swim and says “quack”?",emoji:"🦆",options:["Sheep","Duck","Chicken","Horse"],answer:"Duck"},
 {category:"VOCABULARY",text:"Which animal gives us wool?",emoji:"🐑",options:["Pig","Cow","Sheep","Duck"],answer:"Sheep"},
 {category:"VOCABULARY",text:"Which animal says “oink”?",emoji:"🐷",options:["Pig","Horse","Chicken","Cow"],answer:"Pig"},
 {category:"VOCABULARY",text:"Which animal can neigh?",emoji:"🐴",options:["Duck","Horse","Sheep","Pig"],answer:"Horse"}
];
let teams=[], qIndex=0, timerId=null, seconds=20, currentAnswered=false, results=[];
let mediaRecorder=null, chunks=[];
const getStore=()=>JSON.parse(localStorage.getItem("eqData")||'{"sessions":[],"writing":[]}');
const saveStore=d=>localStorage.setItem("eqData",JSON.stringify(d));

/* Supabase: acceso exclusivo para docentes autenticados. */
let supabaseClient = null;
let teacherSession = null;

function updateTeacherAuth(session) {
  teacherSession = session || null;
  const signedIn = Boolean(teacherSession?.user);
  $("#teacherLoginForm")?.classList.toggle("hidden", signedIn);
  $("#teacherSignedIn")?.classList.toggle("hidden", !signedIn);
  $("#teacherDashboardContent")?.classList.toggle("hidden", !signedIn);
  if ($("#teacherIdentity")) {
    $("#teacherIdentity").textContent = signedIn
      ? `Sesión iniciada: ${teacherSession.user.email || "Docente"}`
      : "";
  }
  if ($("#teacherAuthFeedback") && signedIn) {
    $("#teacherAuthFeedback").textContent = "Acceso docente confirmado. La conexión de grupos y partidas se configurará en el siguiente paso.";
  }
}

function initTeacherAuth() {
  const config = window.EQ_SUPABASE_CONFIG;
  const configured = config &&
    typeof config.url === "string" && config.url.startsWith("https://") &&
    typeof config.publishableKey === "string" &&
    config.publishableKey.startsWith("sb_publishable_");

  if (!window.supabase?.createClient) {
    $("#teacherAuthFeedback").textContent = "No se pudo cargar la biblioteca de conexión. Comprueba tu conexión a internet.";
    $("#teacherLoginBtn").disabled = true;
    return;
  }
  if (!configured) {
    $("#teacherAuthFeedback").textContent = "Falta configurar el Project URL y la Publishable key en supabase-config.js.";
    $("#teacherLoginBtn").disabled = true;
    return;
  }

  supabaseClient = window.supabase.createClient(config.url, config.publishableKey);

  $("#teacherLoginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("#teacherEmail").value.trim();
    const password = $("#teacherPassword").value;
    const button = $("#teacherLoginBtn");
    button.disabled = true;
    $("#teacherAuthFeedback").textContent = "Verificando acceso…";
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    button.disabled = false;
    if (error) {
      $("#teacherAuthFeedback").textContent = "No se pudo iniciar sesión. Verifica el correo y la contraseña.";
      return;
    }
    updateTeacherAuth(data.session);
  });

  $("#teacherLogoutBtn").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      $("#teacherAuthFeedback").textContent = "No se pudo cerrar la sesión. Inténtalo de nuevo.";
      return;
    }
    updateTeacherAuth(null);
  });

  supabaseClient.auth.getSession().then(({ data, error }) => {
    if (error) {
      $("#teacherAuthFeedback").textContent = "No se pudo recuperar la sesión docente.";
      return;
    }
    updateTeacherAuth(data.session);
  });

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    updateTeacherAuth(session);
  });
}

initTeacherAuth();

function navigate(page){$$(".page").forEach(p=>p.classList.toggle("active",p.id===page));$$(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===page));if(page==="teacher")renderDashboard();window.scrollTo({top:0,behavior:"smooth"});}
$$(".tab").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>{navigate(b.dataset.goto);if(b.dataset.mode)switchSkill(b.dataset.mode)}));

function renderTeamFields(){const n=Number($("#teamCount").value);$("#teamNames").innerHTML=Array.from({length:n},(_,i)=>`<input aria-label="Nombre del equipo ${i+1}" class="team-name" value="Team ${["Lions","Tigers","Eagles","Sharks","Wolves"][i]}" maxlength="24">`).join("");}
$("#teamCount").addEventListener("change",renderTeamFields);renderTeamFields();

function startBattle(){
 clearInterval(timerId);teams=$$(".team-name").map((el,i)=>({name:el.value.trim()||`Team ${i+1}`,score:0}));qIndex=0;results=[];
 $("#leaderboard").classList.add("hidden");$("#battlePlay").classList.remove("hidden");renderQuestion();
}
$("#startBattle").addEventListener("click",startBattle);
function renderQuestion(){
 currentAnswered=false;seconds=20;const q=sampleQuestions[qIndex];
 $("#questionCount").textContent=`Pregunta ${qIndex+1} de ${sampleQuestions.length}`;$("#timer").textContent=seconds;
 $("#progressBar").style.width=`${qIndex/sampleQuestions.length*100}%`;
 $("#questionCategory").textContent=q.category;$("#questionText").textContent=q.text;$("#questionVisual").textContent=q.emoji;
 $("#feedback").textContent="Elige un equipo y registra su respuesta.";
 $("#answerOptions").innerHTML=q.options.map(o=>`<button class="answer" data-answer="${o}">${o}</button>`).join("");
 $("#activeTeam")?.remove();
 // Team-first turn-taking: choose a team before its answer is recorded.
 $("#answerOptions").insertAdjacentHTML("beforebegin",`<label class="muted tiny" for="activeTeam">¿Qué equipo está respondiendo?</label><select id="activeTeam">${teams.map((t,i)=>`<option value="${i}">${escapeHtml(t.name)}</option>`).join("")}</select>`);
 $$("#answerOptions .answer").forEach(btn=>btn.addEventListener("click",()=>answer(btn.dataset.answer,Number($("#activeTeam").value),btn)));
 $("#nextQuestion").disabled=true;
 clearInterval(timerId);timerId=setInterval(()=>{seconds--;$("#timer").textContent=seconds;if(seconds<=0){clearInterval(timerId);if(!currentAnswered){currentAnswered=true;$("#feedback").textContent="¡Tiempo terminado!";$("#nextQuestion").disabled=false;disableAnswers();}}},1000);
}
function answer(value,teamIndex,btn){
 if(currentAnswered)return;currentAnswered=true;clearInterval(timerId);
 const q=sampleQuestions[qIndex],correct=value===q.answer,earned=correct?Math.max(10,100+seconds*2):0;
 if(correct)teams[teamIndex].score+=earned;
 results.push({team:teams[teamIndex].name,question:q.text,response:value,correct,points:earned});
 $("#feedback").textContent=correct?`¡Correcto! ${teams[teamIndex].name} gana ${earned} puntos.`:`Respuesta correcta: ${q.answer}.`;
 btn.classList.add(correct?"correct":"wrong");$$("#answerOptions .answer").forEach(b=>{b.disabled=true;if(b.dataset.answer===q.answer)b.classList.add("correct")});
 $("#nextQuestion").disabled=false;
}
function disableAnswers(){$$("#answerOptions .answer").forEach(b=>b.disabled=true)}
$("#nextQuestion").addEventListener("click",()=>{qIndex++;if(qIndex<sampleQuestions.length)renderQuestion();else finishBattle()});
function finishBattle(){
 clearInterval(timerId);$("#battlePlay").classList.add("hidden");$("#leaderboard").classList.remove("hidden");
 const sorted=[...teams].sort((a,b)=>b.score-a.score);
 $("#leaderRows").innerHTML=sorted.map((t,i)=>`<div class="leader-row"><span>${["🥇","🥈","🥉","⭐","⭐"][i]} ${escapeHtml(t.name)}</span><span>${t.score} pts</span></div>`).join("");
 const data=getStore();data.sessions.unshift({date:new Date().toISOString(),name:$("#quizName").value,teams:sorted,answers:results});saveStore(data);renderDashboard();
}
$("#restartBattle").addEventListener("click",startBattle);

function switchSkill(skill){$$(".skill").forEach(b=>b.classList.toggle("active",b.dataset.skill===skill));$$(".skill-panel").forEach(p=>p.classList.toggle("hidden",p.id!==skill+"Panel"));}
$$(".skill").forEach(b=>b.addEventListener("click",()=>switchSkill(b.dataset.skill)));
const listenItems=[{word:"sheep",emoji:"🐑",options:["Sheep","Ship","Fish"],answer:"Sheep"},{word:"horse",emoji:"🐴",options:["House","Horse","Mouse"],answer:"Horse"},{word:"duck",emoji:"🦆",options:["Duck","Dog","Doll"],answer:"Duck"}];
let listenIndex=0;
function renderListen(){const item=listenItems[listenIndex%listenItems.length];$("#listenPrompt").textContent=item.emoji;$("#listenOptions").innerHTML=item.options.map(x=>`<button class="answer" data-v="${x}">${x}</button>`).join("");$("#listenFeedback").textContent="";$$("#listenOptions button").forEach(b=>b.addEventListener("click",()=>{$$("#listenOptions button").forEach(x=>x.disabled=true);const ok=b.dataset.v===item.answer;b.classList.add(ok?"correct":"wrong");$("#listenFeedback").textContent=ok?"Excellent!":"Try again. The word was "+item.answer+".";listenIndex++;setTimeout(renderListen,1200)}));}
renderListen();
$("#speakWord").addEventListener("click",()=>{const item=listenItems[listenIndex%listenItems.length];if(!("speechSynthesis"in window)){ $("#listenFeedback").textContent="La lectura de voz no está disponible en este navegador.";return;}const u=new SpeechSynthesisUtterance(item.word);u.lang="en-US";u.rate=.82;speechSynthesis.cancel();speechSynthesis.speak(u)});

$("#recordBtn").addEventListener("click",async()=>{
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$("#recordStatus").textContent="Este navegador no permite grabar audio. Prueba Chrome actualizado y conexión segura (HTTPS).";return;}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];mediaRecorder=new MediaRecorder(stream);mediaRecorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};mediaRecorder.onstop=()=>{const blob=new Blob(chunks,{type:mediaRecorder.mimeType||"audio/webm"});$("#audioPlayback").src=URL.createObjectURL(blob);$("#audioPlayback").classList.remove("hidden");stream.getTracks().forEach(t=>t.stop());$("#recordStatus").textContent="Grabación lista. Puedes escucharla; no se ha enviado a ningún servidor.";};mediaRecorder.start();$("#recordBtn").disabled=true;$("#stopBtn").disabled=false;$("#recordStatus").textContent="Grabando…";}catch(e){$("#recordStatus").textContent="No se pudo acceder al micrófono. Revisa los permisos de la tableta.";}
});
$("#stopBtn").addEventListener("click",()=>{if(mediaRecorder?.state==="recording"){mediaRecorder.stop();$("#recordBtn").disabled=false;$("#stopBtn").disabled=true;}});
$("#readingOptions").innerHTML=["One","Two","Three","Four"].map(x=>`<button class="answer" data-v="${x}">${x}</button>`).join("");
$$("#readingOptions button").forEach(b=>b.addEventListener("click",()=>{$$("#readingOptions button").forEach(x=>x.disabled=true);const ok=b.dataset.v==="Two";b.classList.add(ok?"correct":"wrong");$("#readingFeedback").textContent=ok?"Great reading!":"Read again: Tom sees two white sheep."}));
$("#saveWriting").addEventListener("click",()=>{const value=$("#writingAnswer").value.trim();if(!value){$("#writingFeedback").textContent="Escribe una oración antes de guardar.";return;}const d=getStore();d.writing.unshift({date:new Date().toISOString(),text:value});saveStore(d);$("#writingFeedback").textContent="Respuesta guardada en este dispositivo. El docente puede revisarla.";$("#writingAnswer").value="";renderDashboard()});

function renderDashboard(){const d=getStore();$("#statSessions").textContent=d.sessions.length;$("#statPoints").textContent=d.sessions.reduce((s,x)=>s+x.teams.reduce((a,t)=>a+t.score,0),0);$("#statWriting").textContent=d.writing.length;$("#recentResults").innerHTML=d.sessions.length?d.sessions.slice(0,8).map(s=>`<div class="result-item"><b>${escapeHtml(s.name)}</b><br><span class="muted">${new Date(s.date).toLocaleString()} · ${s.teams.map(t=>`${escapeHtml(t.name)}: ${t.score} pts`).join(" | ")}</span></div>`).join(""):'<p class="muted">Todavía no hay resultados.</p>';}
$("#exportData").addEventListener("click",()=>{const d=getStore();const rows=[["Fecha","Reto","Equipo","Puntos"],...d.sessions.flatMap(s=>s.teams.map(t=>[s.date,s.name,t.name,t.score]))];const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n");download("english-quest-resultados.csv",csv,"text/csv;charset=utf-8")});
$("#clearData").addEventListener("click",()=>{if(confirm("¿Borrar todos los resultados y textos guardados en este dispositivo?")){localStorage.removeItem("eqData");renderDashboard()}});
function download(name,data,type){const a=document.createElement("a");const url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function connection(){const el=$("#connection");el.textContent=navigator.onLine?"Conectado":"Modo sin conexión";el.style.background=navigator.onLine?"#293a70":"#70452e";}
window.addEventListener("online",connection);window.addEventListener("offline",connection);connection();
if("serviceWorker"in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
let installPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("#installBtn").hidden=false});
$("#installBtn").addEventListener("click",async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("#installBtn").hidden=true;}});
