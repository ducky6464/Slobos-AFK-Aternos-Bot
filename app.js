(() => {
  const $ = (s) => document.querySelector(s);
  const canvas = $("#graph"), ctx = canvas.getContext("2d");
  const palette = ["#a392ff", "#50c7ae", "#f1a65b", "#ec7e9a", "#65a9ef", "#d6c45c"];
  let expressions = [{ id: 1, value: "x^2", color: palette[0] }];
  let nextId = 2, scale = 48, origin = { x: 0, y: 0 }, dragging = false, last = null;
  let calc = "";

  function tokenize(source) {
    const s = source.replace(/\s+/g, "").replace(/π/g, "pi").replace(/×/g, "*").replace(/÷/g, "/");
    const raw = s.match(/(?:\d+(?:\.\d*)?|\.\d+)|[a-zA-Z_]+|[()+\-*/^,]/g);
    if (!raw || raw.join("") !== s) throw Error("Use numbers, x, parentheses, and standard math operators.");
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const t = raw[i], prev = out[out.length - 1];
      if (prev && ["number","variable","right","constant"].includes(prev.type) && /^(?:\d|\.|[a-zA-Z_(])/.test(t)) out.push({ type: "op", value: "*" });
      if (/^(?:\d|\.)/.test(t)) out.push({ type: "number", value: Number(t) });
      else if (/^[a-zA-Z_]+$/.test(t)) out.push({ type: t === "x" ? "variable" : ["pi","e"].includes(t) ? "constant" : "name", value: t });
      else if (t === "(") out.push({ type: "left", value: t });
      else if (t === ")") out.push({ type: "right", value: t });
      else if (t === ",") out.push({ type: "comma", value: t });
      else out.push({ type: "op", value: t });
    }
    return out;
  }
  function graphSource(source) {
    let s = String(source || "").trim().replace(/[−]/g, "-");
    s = s.replace(/^(?:y|f\s*\(\s*x\s*\)|[a-z]\s*\(\s*x\s*\))\s*=/i, "");
    return s.trim();
  }
  function parse(source, xValue = 0) {
    const ts = tokenize(source); let p = 0;
    const peek = () => ts[p], take = () => ts[p++];
    function primary() {
      const t = take(); if (!t) throw Error("Incomplete expression.");
      if (t.type === "number") return t.value;
      if (t.type === "variable") return xValue;
      if (t.type === "constant") return t.value === "pi" ? Math.PI : Math.E;
      if (t.type === "left") { const v = expression(); if (!peek() || take().type !== "right") throw Error("Missing closing parenthesis."); return v; }
      if (t.type === "name") {
        if (!peek() || take().type !== "left") throw Error("Put parentheses after " + t.value + ".");
        const a = expression(); if (!peek() || take().type !== "right") throw Error("Missing closing parenthesis.");
        const fn = {sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,log:Math.log10,ln:Math.log,exp:Math.exp,floor:Math.floor,ceil:Math.ceil};
        if (!fn[t.value]) throw Error("Unsupported function: " + t.value);
        return fn[t.value](a);
      }
      throw Error("Check the expression.");
    }
    function unary() { if (peek()?.value === "+" || peek()?.value === "-") { const op = take().value, v = unary(); return op === "-" ? -v : v; } return power(); }
    function power() { const a = primary(); if (peek()?.value === "^") { take(); return Math.pow(a, unary()); } return a; }
    function term() { let a = unary(); while (["*","/"].includes(peek()?.value)) { const op = take().value, b = unary(); a = op === "*" ? a*b : a/b; } return a; }
    function expression() { let a = term(); while (peek()?.value === "+" || peek()?.value === "-") { const op = take().value, b = term(); a = op === "+" ? a+b : a-b; } return a; }
    const result = expression(); if (p !== ts.length) throw Error("Check the expression."); return result;
  }
  function renderExpressions() {
    $("#expressionList").innerHTML = "";
    expressions.forEach(e => {
      const row = document.createElement("div"); row.className = "expression-item";
      const color = document.createElement("span"); color.className = "expression-color"; color.style.background = e.color;
      const input = document.createElement("input"); input.value = e.value; input.placeholder = "y = ... or x^2"; input.setAttribute("aria-label", "Function expression"); input.title = "Examples: x^2, y = 2x + 1, 3(x + 2), sin(x)";
      input.addEventListener("input", () => { e.value = input.value; draw(); });
      const remove = document.createElement("button"); remove.className = "remove-expression"; remove.textContent = "×"; remove.setAttribute("aria-label", "Remove expression");
      remove.addEventListener("click", () => { expressions = expressions.filter(x => x.id !== e.id); renderExpressions(); });
      row.append(color, input, remove); $("#expressionList").append(row);
    });
    $("#plotCount").textContent = expressions.length + (expressions.length === 1 ? " expression" : " expressions");
    draw();
  }
  function addExpression(value = "") { expressions.push({id:nextId++,value,color:palette[(nextId-2)%palette.length]}); renderExpressions(); const inputs=$("#expressionList").querySelectorAll("input"); inputs[inputs.length-1]?.focus(); }
  function resize() { const r=canvas.getBoundingClientRect(), d=window.devicePixelRatio||1; canvas.width=Math.max(1,Math.round(r.width*d)); canvas.height=Math.max(1,Math.round(r.height*d)); ctx.setTransform(d,0,0,d,0,0); draw(); }
  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    ctx.clearRect(0,0,w,h);ctx.fillStyle=document.documentElement.classList.contains("light")?"#ffffff":"#171717";ctx.fillRect(0,0,w,h);
    const ox=w/2-origin.x*scale, oy=h/2+origin.y*scale;
    ctx.lineWidth=1;ctx.strokeStyle=document.documentElement.classList.contains("light")?"#e7e9f0":"#252a34";
    const step=scale>=75?1:scale>=30?2:scale>=14?5:10;
    for(let x=ox% (step*scale);x<w;x+=step*scale){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=oy% (step*scale);y<h;y+=step*scale){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.strokeStyle=document.documentElement.classList.contains("light")?"#8992a4":"#717b8d";ctx.lineWidth=1.3;
    if(oy>=0&&oy<=h){ctx.beginPath();ctx.moveTo(0,oy);ctx.lineTo(w,oy);ctx.stroke();}
    if(ox>=0&&ox<=w){ctx.beginPath();ctx.moveTo(ox,0);ctx.lineTo(ox,h);ctx.stroke();}
    ctx.fillStyle=document.documentElement.classList.contains("light")?"#667085":"#929bad";ctx.font="10px ui-monospace,monospace";
    for(let x=Math.ceil((-ox)/(step*scale))*step;x*scale+ox<w/1;x+=step){if(x*scale+ox>=0)ctx.fillText(String(x),x*scale+ox+3,Math.min(h-5,Math.max(12,oy+13)));}
    for(let y=Math.ceil((-oy)/(step*scale))*step;y*scale+oy<h;y+=step){if(y*scale+oy>=0)ctx.fillText(String(-y),Math.min(w-18,Math.max(4,ox+5)),y*scale+oy-4);}
    expressions.forEach(e=>{
      const raw=String(e.value||"").trim().replace(/[−]/g,"-");
      if(!raw)return;
      // x = constant is a vertical line, not a y=f(x) curve.
      const vertical=raw.match(/^x\\s*=\\s*(.+)$/i);
      if(vertical){
        try{
          const xValue=parse(vertical[1],0), px=ox+xValue*scale;
          if(Number.isFinite(px)&&px>=0&&px<=w){ctx.beginPath();ctx.strokeStyle=e.color;ctx.lineWidth=2.2;ctx.moveTo(px,0);ctx.lineTo(px,h);ctx.stroke();}
        }catch{}
        return;
      }
      const source=graphSource(raw);
      ctx.beginPath();ctx.strokeStyle=e.color;ctx.lineWidth=2.2;
      let started=false;
      for(let px=0;px<w;px+=2){
        const x=(px-ox)/scale;let y;
        try{y=parse(source,x);}catch{started=false;continue;}
        const py=oy-y*scale;
        if(!Number.isFinite(py)||Math.abs(py)>h*5){started=false;continue;}
        if(!started){ctx.moveTo(px,py);started=true;}else ctx.lineTo(px,py);
      }
      ctx.stroke();
    });
  }
  function addCalc(value){calc+=value;$("#calcExpression").textContent=calc||"0";$("#calcResult").textContent=""; }
  function calculate(){try{const v=parse(calc.replace(/×/g,"*").replace(/÷/g,"/"));$("#calcResult").textContent=Number.isFinite(v)?String(Number(v.toFixed(10))):"Undefined";}catch(e){$("#calcResult").textContent=e.message;}}
  document.querySelector(".calc-clear").addEventListener("click",()=>{calc="";$("#calcExpression").textContent="0";$("#calcResult").textContent="Ready";});
  document.querySelectorAll(".calc-tab").forEach(tab=>tab.addEventListener("click",()=>{document.querySelectorAll(".calc-tab").forEach(t=>t.classList.remove("active"));tab.classList.add("active");}));
  document.querySelector(".calc-angle").addEventListener("click",e=>{e.currentTarget.textContent=e.currentTarget.textContent.startsWith("RAD")?"DEG ▾":"RAD ▾";});
  $("#calcKeys").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.action==="clear"){calc="";$("#calcExpression").textContent="0";$("#calcResult").textContent="Ready";}else if(b.dataset.action==="backspace"){calc=calc.slice(0,-1);$("#calcExpression").textContent=calc||"0";}else if(b.dataset.action==="equals")calculate();else addCalc(b.dataset.value);});
  $("#addExpression").addEventListener("click",()=>addExpression());$("#addExpressionBottom").addEventListener("click",()=>addExpression());
  document.querySelectorAll("[data-insert]").forEach(b=>b.addEventListener("click",()=>addExpression(b.dataset.insert)));
  $("#zoomIn").addEventListener("click",()=>{scale=Math.min(220,scale*1.25);draw();});$("#zoomOut").addEventListener("click",()=>{scale=Math.max(8,scale/1.25);draw();});$("#resetView").addEventListener("click",()=>{scale=48;origin={x:0,y:0};draw();});
  canvas.addEventListener("wheel",e=>{e.preventDefault();const old=scale;scale=Math.max(8,Math.min(220,scale*(e.deltaY<0?1.12:.89)));const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;origin.x+=(mx-r.width/2)*(1/old-1/scale);origin.y-=(my-r.height/2)*(1/old-1/scale);draw();},{passive:false});
  canvas.addEventListener("pointerdown",e=>{dragging=true;last={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();if(dragging&&last){origin.x-=(e.clientX-last.x)/scale;origin.y+=(e.clientY-last.y)/scale;last={x:e.clientX,y:e.clientY};draw();}const x=(e.clientX-r.left-canvas.clientWidth/2)/scale+origin.x,y=-(e.clientY-r.top-canvas.clientHeight/2)/scale+origin.y;$("#coordinates").textContent="x: "+x.toFixed(2)+" · y: "+y.toFixed(2);});["pointerup","pointercancel","lostpointercapture"].forEach(n=>canvas.addEventListener(n,()=>{dragging=false;last=null;}));
  $("#themeToggle").addEventListener("click",()=>{document.documentElement.classList.toggle("light");draw();});
  const tutor=$("#tutorPanel");$("#tutorLauncher").addEventListener("click",()=>{tutor.hidden=!tutor.hidden;$("#chatInput").focus();});$("#closeTutor").addEventListener("click",()=>tutor.hidden=true);
  function bubble(text,who){const el=document.createElement("div");el.className="chat-bubble "+who;el.textContent=text;$("#chatMessages").append(el);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;return el;}
  const chatHistory = [
    { role: "assistant", content: "Hey! I can explain graphing, equations, functions, and calculator steps. What are you working on?" }
  ];
  $("#chatForm").addEventListener("submit", async e => {
    e.preventDefault();
    const input = $("#chatInput"), q = input.value.trim();
    if (!q) return;
    input.value = "";
    bubble(q, "user");
    chatHistory.push({ role: "user", content: q });
    const pending = bubble("Thinking…", "assistant");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatHistory.slice(-12) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        pending.textContent = "Tutor error: " + (data.error || ("HTTP " + res.status));
        chatHistory.pop();
        return;
      }
      const answer = String(data.reply || "The AI returned an empty response. Try again.").trim();
      pending.textContent = answer;
      chatHistory.push({ role: "assistant", content: answer });
    } catch (error) {
      pending.textContent = "Connection error: " + (error?.message || "Could not reach the tutor service.");
      chatHistory.pop();
    }
  });
  window.addEventListener("resize",resize);renderExpressions();resize();
})();