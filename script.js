const habitInput = document.getElementById("habitInput");
const habitGoalInput = document.getElementById("habitGoal");
const addHabitBtn = document.getElementById("addHabitBtn");
const habitList = document.getElementById("habitList");
const themeToggle = document.getElementById("themeToggle");

const totalHabitsEl = document.getElementById("totalHabits");
const completedTodayEl = document.getElementById("completedToday");
const successRateEl = document.getElementById("successRate");

const chartCanvas = document.getElementById("progressChart");
const ctx = chartCanvas.getContext("2d");

let habits = JSON.parse(localStorage.getItem("proHabits")) || [];
let draggedId = null;

/* ---------------- UTIL ---------------- */
function getToday(){ return new Date().toISOString().split("T")[0]; }
function save(){ localStorage.setItem("proHabits",JSON.stringify(habits)); }

/* ---------------- ADD HABIT ---------------- */
function addHabit(){
  const name = habitInput.value.trim();
  const goal = parseInt(habitGoalInput.value);
  if(!name||!goal) return;
  habits.push({id:Date.now(),name,goal,completedDates:[]});
  habitInput.value=''; habitGoalInput.value='';
  save(); render();
}
addHabitBtn.addEventListener("click",addHabit);

/* ---------------- DELETE ---------------- */
function deleteHabit(id){
  habits = habits.filter(h=>h.id!==id);
  save(); render();
}

/* ---------------- MARK DONE ---------------- */
function markDone(id){
  const habit = habits.find(h=>h.id===id);
  const today = getToday();
  if(!habit.completedDates.includes(today)){
    habit.completedDates.push(today);
    save(); render();
  }
}

/* ---------------- STREAK ---------------- */
function calculateStreak(dates){
  let streak=0;
  let current = new Date(getToday());
  const sorted = [...dates].sort().reverse();
  for(let dateStr of sorted){
    const date=new Date(dateStr);
    const diff = Math.floor((current-date)/(1000*60*60*24));
    if(diff===streak) streak++; else break;
  }
  return streak;
}

/* ---------------- BADGES ---------------- */
function getBadge(streak){
  if(streak>=30) return "🏆 30 Day Master";
  if(streak>=7) return "🥇 7 Day Warrior";
  if(streak>=3) return "🔥 3 Day Starter";
  return "";
}

/* ---------------- CALENDAR ---------------- */
function generateCalendar(dates){
  let html = `<div class="calendar">`;
  for(let i=29;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const dateStr=d.toISOString().split("T")[0];
    const completed = dates.includes(dateStr);
    html+=`<span style="background:${completed?'#2ecc71':'rgba(255,255,255,0.2)'}"></span>`;
  }
  html+="</div>"; return html;
}

/* ---------------- DASHBOARD ---------------- */
function updateDashboard(completedToday){
  const total = habits.length;
  const successRate = total===0?0:Math.round((completedToday/total)*100);
  totalHabitsEl.textContent=total;
  completedTodayEl.textContent=completedToday;
  successRateEl.textContent=successRate+"%";
}

/* ---------------- CHART ---------------- */
function drawChart(){
  chartCanvas.width = chartCanvas.offsetWidth;
  chartCanvas.height = 200;
  ctx.clearRect(0,0,chartCanvas.width,chartCanvas.height);
  const last7 = [];
  for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); last7.push(d.toISOString().split("T")[0]); }
  const data = last7.map(day=>habits.filter(h=>h.completedDates.includes(day)).length);
  const max = Math.max(...data,1);
  const barWidth = chartCanvas.width/7;
  data.forEach((val,i)=>{
    const height = (val/max)*150;
    ctx.fillStyle="#4facfe";
    ctx.fillRect(i*barWidth+20,180-height,barWidth-40,height);
  });
}

/* ---------------- DRAG & DROP ---------------- */
function enableDrag(card,habit){
  card.draggable=true;
  card.addEventListener("dragstart",()=>{ draggedId=habit.id; card.classList.add("dragging"); });
  card.addEventListener("dragend",()=>{ card.classList.remove("dragging"); });
  card.addEventListener("dragover",e=>e.preventDefault());
  card.addEventListener("drop",()=>{
    const draggedIndex = habits.findIndex(h=>h.id===draggedId);
    const dropIndex = habits.findIndex(h=>h.id===habit.id);
    const [removed] = habits.splice(draggedIndex,1);
    habits.splice(dropIndex,0,removed);
    save(); render();
  });
}

/* ---------------- THEME ---------------- */
function loadTheme(){
  if(localStorage.getItem("theme")==="light"){ document.body.classList.add("light"); themeToggle.textContent="☀️"; }
}
themeToggle.addEventListener("click",()=>{
  document.body.classList.toggle("light");
  if(document.body.classList.contains("light")){
    localStorage.setItem("theme","light"); themeToggle.textContent="☀️";
  }else{ localStorage.setItem("theme","dark"); themeToggle.textContent="🌙"; }
});
loadTheme();

/* ---------------- RENDER ---------------- */
function render(){
  habitList.innerHTML="";
  const today=getToday();
  let completedToday=0;
  habits.forEach(habit=>{
    const isCompleted = habit.completedDates.includes(today);
    if(isCompleted) completedToday++;
    const streak = calculateStreak(habit.completedDates);
    const badge = getBadge(streak);
    const card = document.createElement("div");
    card.className="habit-card"; if(isCompleted) card.classList.add("completed");
    card.innerHTML=`
      <div class="habit-info">
        <strong>${habit.name}</strong>
        <div>🎯 Goal: ${habit.goal}/week</div>
        <div>🔥 ${streak} day streak</div>
        ${badge?`<div class="badge">${badge}</div>`:""}
        ${generateCalendar(habit.completedDates)}
      </div>
      <div class="actions">
        <button class="done-btn" ${isCompleted?"disabled":""}>${isCompleted?"Completed":"Done Today"}</button>
        <button class="delete-btn">Delete</button>
      </div>
    `;
    card.querySelector(".done-btn").addEventListener("click",()=>markDone(habit.id));
    card.querySelector(".delete-btn").addEventListener("click",()=>deleteHabit(habit.id));
    enableDrag(card,habit);
    habitList.appendChild(card);
  });
  updateDashboard(completedToday);
  drawChart();
}
render();