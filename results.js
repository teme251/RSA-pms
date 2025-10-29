// RSA-PMS Results logic
const LS_URL = "results_api_url";
const byId = (id)=>document.getElementById(id);
const statusFrom = (score)=> score>=85? "Excellent" : score>=70? "On Track" : "Needs Coaching";

// Save/restore API URL
byId("apiUrl").value = localStorage.getItem(LS_URL) || "";
byId("saveBtn").addEventListener("click", ()=>{
  localStorage.setItem(LS_URL, byId("apiUrl").value);
  load();
});

// Interactions
byId("search").addEventListener("input", render);
document.addEventListener("DOMContentLoaded", load);

// Data
let rows = [], latestRows = [], sortKey="overall", sortDir="desc";

async function load(){
  const url = localStorage.getItem(LS_URL);
  if(!url){
    rows = demoData();
    computeLatest();
    return;
  }
  try{
    const res = await fetch(url, {cache:"no-store"});
    const json = await res.json();
    rows = Array.isArray(json.data)? json.data : [];
  }catch(e){
    alert("Failed to load data. Showing demo sample.\n" + e.message);
    rows = demoData();
  }
  computeLatest();
}

function computeLatest(){
  // pick latest entry per associate (by timestamp)
  const map = new Map();
  for(const r of rows){
    const k = r.name;
    const t = new Date(r.timestamp||0).getTime();
    const prev = map.get(k);
    if(!prev || t > new Date(prev.timestamp||0).getTime()){
      map.set(k, r);
    }
  }
  latestRows = [...map.values()].map(r => ({
    name: r.name,
    shift: r.shift || "-",
    overall: Number((+r.overall||0).toFixed(1)),
    status: statusFrom(+r.overall||0),
    last: (r.timestamp||"").slice(0,10)
  }));
  render();
}

function render(){
  const q = (byId("search").value||"").toLowerCase();
  const list = latestRows
    .filter(r=> r.name.toLowerCase().includes(q))
    .sort((a,b)=>{
      const dir = sortDir==="asc" ? 1 : -1;
      if(["name","shift","status","last"].includes(sortKey)) return a[sortKey].localeCompare(b[sortKey]) * dir;
      return (a[sortKey]-b[sortKey]) * dir;
    });

  const tb = byId("tbody");
  tb.innerHTML = "";
  for(const r of list){
    const tr = document.createElement("tr");
    const statusClass = r.status==="Excellent" ? "ex" : r.status==="On Track" ? "tr" : "nc";
    tr.innerHTML = `
      <td>${r.name}</td>
      <td><span class="badge">${r.shift}</span></td>
      <td>${r.overall.toFixed(1)}</td>
      <td><span class="status ${statusClass}">${r.status}</span></td>
      <td>${r.last}</td>
    `;
    tb.appendChild(tr);
  }
  byId("empty").style.display = list.length ? "none" : "block";

  // KPIs
  const avg = list.reduce((a,r)=> a + r.overall, 0) / (list.length || 1);
  const exc = list.filter(r=> r.status === "Excellent").length;
  const need = list.filter(r=> r.status === "Needs Coaching").length;
  byId("kpiA").textContent = list.length;
  byId("kpiAvg").textContent = isFinite(avg) ? avg.toFixed(1) : "—";
  byId("kpiExc").textContent = exc;
  byId("kpiNeed").textContent = need;
}

// Sorting handlers
document.addEventListener("click", (e)=>{
  const th = e.target.closest("th[data-sort]");
  if(!th) return;
  const key = th.getAttribute("data-sort");
  if(sortKey === key) sortDir = sortDir==="asc" ? "desc" : "asc";
  else { sortKey = key; sortDir = "desc"; }
  render();
});

function demoData(){
  return [
    {name:"Li Wei", shift:"Evening", overall:98.0, timestamp:"2025-10-29T18:00:00Z"},
    {name:"John Smith", shift:"Morning", overall:86.0, timestamp:"2025-10-28T18:00:00Z"},
    {name:"Carlos Rodriguez", shift:"Morning", overall:62.0, timestamp:"2025-10-29T18:00:00Z"},
    {name:"Emily Davis", shift:"Evening", overall:80.0, timestamp:"2025-10-28T18:00:00Z"},
  ];
}
