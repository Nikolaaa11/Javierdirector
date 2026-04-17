import{useState,useMemo}from"react";
import{BarChart,Bar,PieChart,Pie,Cell,AreaChart,Area,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer,Legend,ReferenceLine}from"recharts";
import{EQ,FL}from"./data.js";
import{calcHI,hiColor,hiLabel,rcmConsequence,calcPF,rcmStrategies,generateDiagnostic}from"./engine.js";

const T={bg:"#F2F8F7",cr:"#EAF5F2",cr2:"#D9EFE9",nav:"#044840",nb:"#066B5A",bd:"#A8D8CF",bd2:"#D9EFE9",tx:"#030E0C",tx2:"#1A3530",txM:"#3A5A52",txH:"#6A8880",ac:"#f59e0b",tq:"#0A9B82",tqD:"#077060",rd:"#C0001E",gn:"#22C55E",am:"#A86000",w:"#fff"};
const mn="'Share Tech Mono',monospace",rj="'Rajdhani',sans-serif",bc="'Barlow Condensed',sans-serif";
const CL=["#0A9B82","#f59e0b","#3b82f6","#8b5cf6","#ef4444","#06b6d4","#ec4899","#6366f1","#14b8a6","#84cc16","#f97316","#a855f7"];
const fH=h=>h>=1000?`${(h/1000).toFixed(1)}K`:h.toFixed(1);
const fN=n=>n>=1e3?`${(n/1e3).toFixed(1)}K`:n.toString();
const TT=p=><Tooltip contentStyle={{borderRadius:8,border:`1px solid ${T.bd}`,fontSize:11,fontFamily:mn,background:T.w}} {...p}/>;

// ═══ SHARED UI ═══
const Card=({children,style:st})=><div style={{background:T.w,borderRadius:12,border:`1px solid ${T.bd2}`,padding:"18px 20px",...st}}>{children}</div>;
const KPI=({l,v,s,color:cl,ic})=><Card><div style={{display:"flex",alignItems:"center",gap:5,marginBottom:5}}>{ic&&<span style={{fontSize:16}}>{ic}</span>}<span style={{fontSize:9,fontWeight:700,color:T.txM,letterSpacing:".06em",textTransform:"uppercase",fontFamily:bc}}>{l}</span></div><div style={{fontSize:22,fontWeight:700,fontFamily:rj,color:cl||T.tx}}>{v}</div>{s&&<div style={{fontSize:10,color:T.txH,marginTop:2,fontFamily:mn}}>{s}</div>}</Card>;
const Badge=({children,color:cl})=><span style={{fontSize:9,padding:"2px 10px",borderRadius:4,background:`${cl}14`,color:cl,fontWeight:700,fontFamily:bc,letterSpacing:".5px"}}>{children}</span>;
const TH=({cols})=><thead><tr style={{borderBottom:`2px solid ${T.bd}`}}>{cols.map(h=><th key={h} style={{textAlign:"left",padding:"8px 10px",fontSize:9,fontWeight:700,color:T.txM,letterSpacing:".06em",textTransform:"uppercase",fontFamily:bc,whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>;
const Sem=({v})=><div style={{width:10,height:10,borderRadius:"50%",background:hiColor(v),boxShadow:v<40?`0 0 6px ${hiColor(v)}`:"none",flexShrink:0}}/>;
const G=({cols:c,children,mt})=><div style={{display:"grid",gridTemplateColumns:`repeat(${c},1fr)`,gap:12,marginTop:mt||0}}>{children}</div>;
const Sec=({children,sub})=><div style={{marginBottom:16}}><h2 style={{fontSize:18,fontWeight:700,fontFamily:rj,margin:0,letterSpacing:".5px"}}>{children}</h2>{sub&&<p style={{fontSize:12,color:T.txM,marginTop:2}}>{sub}</p>}</div>;
const AccentCard=({children,color:cl,style:st})=><Card style={{borderLeft:`3px solid ${cl}`,borderRadius:"0 12px 12px 0",...st}}>{children}</Card>;

function HIGauge({value:v,size:sz=120}){
  const r=sz*.37,cl=hiColor(v),circ=2*Math.PI*r,arc=circ*.75,off=arc-(arc*Math.min(v,100)/100);
  return<svg width={sz} height={sz*.88} viewBox={`0 0 ${sz} ${sz*.88}`}><circle cx={sz/2} cy={sz*.52} r={r} fill="none" stroke={T.cr2} strokeWidth={sz*.08} strokeDasharray={`${arc} ${circ}`} strokeDashoffset={`${-circ*.125}`} strokeLinecap="round"/><circle cx={sz/2} cy={sz*.52} r={r} fill="none" stroke={cl} strokeWidth={sz*.08} strokeDasharray={`${arc} ${circ}`} strokeDashoffset={`${-circ*.125+off}`} strokeLinecap="round" style={{transition:"all 1s cubic-bezier(.4,0,.2,1)"}}/><text x={sz/2} y={sz*.48} textAnchor="middle" fill={cl} fontSize={sz*.22} fontWeight="700" fontFamily={mn}>{v}</text><text x={sz/2} y={sz*.62} textAnchor="middle" fill={cl} fontSize={sz*.07} fontWeight="700" letterSpacing="2" fontFamily={mn}>{hiLabel(v)}</text></svg>;
}

function PFStageViz({stage}){
  return<div style={{display:"flex",gap:4,alignItems:"center"}}>{[1,2,3,4,5].map(s=><div key={s} style={{width:s<=stage?24:18,height:8,borderRadius:4,background:s<=stage?(s>=4?T.rd:s>=3?T.am:T.tq):T.cr2,transition:"all .3s"}}/>)}<span style={{fontSize:10,fontFamily:mn,color:T.txM,marginLeft:4}}>{stage}/5</span></div>;
}

// ═══ FLEET STUDY ═══
function FleetStudy({onSelect}){
  const data=useMemo(()=>EQ.map(e=>({...e,hi:calcHI(e),rcm:rcmConsequence(e)})),[]);
  const hiAvg=Math.round(data.reduce((s,e)=>s+e.hi,0)/data.length);
  const dispAvg=Math.round(data.reduce((s,e)=>s+e.disp,0)/data.length*10)/10;
  const mttrAvg=Math.round(FL.hrs/FL.ev*100)/100;
  const mtbfAvg=Math.round(data.reduce((s,e)=>s+e.mtbf,0)/data.length);
  const critN=data.filter(e=>e.hi<40).length;
  const riskN=data.filter(e=>e.hi>=40&&e.hi<60).length;
  const cat2N=data.filter(e=>e.rcm.cat<=2).length;
  const unplTot=data.reduce((s,e)=>s+e.up,0);
  const plTot=data.reduce((s,e)=>s+e.pl,0);

  const paretoMF=useMemo(()=>{const tc=FL.mf.reduce((s,m)=>s+m.c,0);let ac=0;return FL.mf.map(m=>{ac+=m.c/tc*100;return{...m,pct:Math.round(m.c/tc*1000)/10,acum:Math.round(ac*10)/10,t80:ac<=80}});},[]);
  const hiDist=[{n:"Normal",v:data.filter(e=>e.hi>=80).length,cl:T.gn},{n:"Alerta",v:data.filter(e=>e.hi>=60&&e.hi<80).length,cl:T.am},{n:"Riesgo",v:data.filter(e=>e.hi>=40&&e.hi<60).length,cl:"#f87171"},{n:"Crítico",v:data.filter(e=>e.hi<40).length,cl:T.rd}];
  const catDist=useMemo(()=>{const m={};data.forEach(e=>{if(!m[e.c])m[e.c]={n:e.c,ev:0,hrs:0,cnt:0};m[e.c].ev+=e.ev;m[e.c].hrs+=e.hrs;m[e.c].cnt++});return Object.values(m).sort((a,b)=>b.hrs-a.hrs)},[data]);
  const [sort,setSort]=useState("hrs");
  const sorted=useMemo(()=>[...data].sort((a,b)=>sort==="hrs"?b.hrs-a.hrs:sort==="ev"?b.ev-a.ev:sort==="hi"?a.hi-b.hi:sort==="disp"?a.disp-b.disp:b.mttr-a.mttr),[data,sort]);

  return<div>
    <Sec sub={`Análisis de confiabilidad RCM II · ${FL.ev.toLocaleString()} eventos · ${FL.neq} equipos · ${FL.per}`}>Estudio de Flota Completa</Sec>
    <G cols={6}><KPI l="Equipos" v={FL.neq} ic="⚙️"/><KPI l="Horas perdidas" v={`${fH(FL.hrs)}h`} color={T.rd} ic="⏱"/><KPI l="HI Flota" v={hiAvg} color={hiColor(hiAvg)} ic="📊"/><KPI l="MTBF prom." v={`${fN(mtbfAvg)}h`} ic="📈"/><KPI l="MTTR prom." v={`${mttrAvg}h`} ic="🔧"/><KPI l="Disponibilidad" v={`${dispAvg}%`} color={dispAvg>=80?T.gn:T.am} ic="⚡"/></G>
    <G cols={4} mt={12}><KPI l="Críticos" v={critN} color={T.rd} ic="🔴" s={`${riskN} en riesgo`}/><KPI l="Consec. operac." v={cat2N} color={T.rd} ic="🏭" s="RCM II Cat.1-2"/><KPI l="No planif." v={unplTot.toLocaleString()} color={T.am} ic="📋" s={`Planif: ${plTot} (${Math.round(plTot/(unplTot+plTot)*100)||0}%)`}/><KPI l="Total eventos" v={FL.ev.toLocaleString()} ic="📊" s={`${fH(FL.hrs)} hrs acumuladas`}/></G>

    <G cols={3} mt={16}>
      <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Health Index de flota</div><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={hiDist} cx="50%" cy="50%" innerRadius={42} outerRadius={72} dataKey="v" paddingAngle={3} strokeWidth={0}>{hiDist.map((d,i)=><Cell key={i} fill={d.cl}/>)}</Pie><TT/><Legend iconType="circle" wrapperStyle={{fontSize:9}} formatter={(_,e)=>e.payload.n}/></PieChart></ResponsiveContainer></Card>
      <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Horas perdidas por categoría</div><ResponsiveContainer width="100%" height={190}><BarChart data={catDist} layout="vertical" margin={{left:70}}><XAxis type="number" tick={{fontSize:9,fill:T.txM,fontFamily:mn}} axisLine={false} tickFormatter={v=>fH(v)}/><YAxis type="category" dataKey="n" tick={{fontSize:10,fill:T.tx2,fontFamily:bc}} axisLine={false} width={70}/><TT formatter={v=>`${fH(v)} hrs`}/><Bar dataKey="hrs" fill={T.rd} radius={[0,4,4,0]} opacity={.8}/></BarChart></ResponsiveContainer></Card>
      <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Tipos de detención</div><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={FL.tp} cx="50%" cy="50%" innerRadius={42} outerRadius={72} dataKey="c" paddingAngle={2} strokeWidth={0}>{FL.tp.map((_,i)=><Cell key={i} fill={CL[i%CL.length]}/>)}</Pie><TT/><Legend iconType="circle" wrapperStyle={{fontSize:9}} formatter={(_,e)=>e.payload.n}/></PieChart></ResponsiveContainer></Card>
    </G>

    <Card style={{marginTop:16}}><div style={{fontSize:14,fontWeight:700,fontFamily:rj,marginBottom:12}}>Pareto — Top modos de falla (flota completa)</div>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["#","Modo de falla","Eventos","Horas","% Ev.","Acum.","80/20"]}/>
        <tbody>{paretoMF.slice(0,15).map((m,i)=><tr key={i} style={{borderBottom:`1px solid ${T.bd2}`,background:m.t80?`${T.rd}04`:""}}>
          <td style={{padding:"7px 10px",fontFamily:mn,color:T.txH,width:30}}>{i+1}</td>
          <td style={{padding:"7px 10px",fontWeight:m.t80?600:400,maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.n}</td>
          <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:600}}>{m.c.toLocaleString()}</td>
          <td style={{padding:"7px 10px",fontFamily:mn,color:T.rd}}>{fH(m.h)}</td>
          <td style={{padding:"7px 10px"}}><div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:48,height:4,borderRadius:2,background:T.cr2,overflow:"hidden"}}><div style={{width:`${Math.min(m.pct,100)}%`,height:"100%",background:T.tq}}/></div><span style={{fontSize:9,fontFamily:mn}}>{m.pct}%</span></div></td>
          <td style={{padding:"7px 10px",fontFamily:mn,color:m.acum<=80?T.tq:T.txH,fontWeight:m.acum<=80?600:400}}>{m.acum}%</td>
          <td style={{padding:"7px 10px"}}>{m.t80&&<Badge color={T.rd}>80%</Badge>}</td>
        </tr>)}</tbody>
      </table>
    </Card>

    <Card style={{marginTop:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div style={{fontSize:14,fontWeight:700,fontFamily:rj}}>Ranking de equipos</div>
        <div style={{display:"flex",gap:4}}>{[{k:"hrs",l:"Horas"},{k:"ev",l:"Eventos"},{k:"hi",l:"HI"},{k:"disp",l:"Disp."},{k:"mttr",l:"MTTR"}].map(s=><button key={s.k} onClick={()=>setSort(s.k)} style={{padding:"3px 8px",borderRadius:5,border:`1px solid ${sort===s.k?T.tq:T.bd2}`,background:sort===s.k?`${T.tq}12`:T.w,fontSize:9,fontWeight:700,cursor:"pointer",color:sort===s.k?T.tq:T.txM,fontFamily:bc}}>{s.l}</button>)}</div>
      </div>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["","Equipo","Cat.","HI","Ev.","Hrs","MTTR","MTBF","Disp.","RCM",""]}/> 
        <tbody>{sorted.map((e,i)=>{const hi=e.hi;return<tr key={i} onClick={()=>onSelect(e)} style={{borderBottom:`1px solid ${T.bd2}`,cursor:"pointer"}} onMouseEnter={ev=>ev.currentTarget.style.background=T.cr} onMouseLeave={ev=>ev.currentTarget.style.background=""}>
          <td style={{padding:"7px 6px"}}><Sem v={hi}/></td>
          <td style={{padding:"7px 10px",fontWeight:600,fontSize:12}}>{e.t}</td>
          <td style={{padding:"7px 10px"}}><Badge color={T.tq}>{e.c}</Badge></td>
          <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:700,color:hiColor(hi)}}>{hi}</td>
          <td style={{padding:"7px 10px",fontFamily:mn}}>{fN(e.ev)}</td>
          <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:600,color:e.hrs>5000?T.rd:e.hrs>2000?T.am:T.tx}}>{fH(e.hrs)}</td>
          <td style={{padding:"7px 10px",fontFamily:mn}}>{e.mttr.toFixed(1)}h</td>
          <td style={{padding:"7px 10px",fontFamily:mn}}>{fN(e.mtbf)}h</td>
          <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:600,color:e.disp>=80?T.gn:e.disp>=60?T.am:T.rd}}>{e.disp}%</td>
          <td style={{padding:"7px 10px"}}><span style={{fontSize:14}}>{e.rcm.icon}</span></td>
          <td style={{padding:"7px 10px",color:T.tq,fontSize:10,fontFamily:bc,fontWeight:700}}>DIAGNOSTICAR →</td>
        </tr>})}</tbody>
      </table>
    </Card>
  </div>;
}

// ═══ EQUIPO DIAGNOSTIC ═══
function EquipoDiag({equipo:e,onBack}){
  const diag=useMemo(()=>generateDiagnostic(e),[e]);
  const {hi,rcm,pf,strategies,pareto,paretoH}=diag;
  const [sec,setSec]=useState("diag");

  const secs=[{i:"diag",l:"Diagnóstico RCM II",ic:"🔍"},{i:"tree",l:"Árbol de fallas",ic:"🌳"},{i:"pf",l:"Intervalo P-F",ic:"🕐"},{i:"plan",l:"Plan de acción",ic:"🔧"},{i:"trend",l:"Tendencia",ic:"📈"}];

  return<div style={{display:"flex",gap:0}}>
    <div style={{width:210,background:T.w,borderRight:`1px solid ${T.bd2}`,padding:"14px 0",flexShrink:0,borderRadius:"12px 0 0 12px",position:"sticky",top:48,height:"calc(100vh - 48px)",overflowY:"auto"}}>
      <div style={{padding:"0 14px 14px",borderBottom:`1px solid ${T.bd2}`}}>
        <button onClick={onBack} style={{border:"none",background:"none",cursor:"pointer",fontSize:11,color:T.tq,padding:0,marginBottom:8,fontFamily:bc,fontWeight:700}}>← VOLVER A FLOTA</button>
        <div style={{display:"flex",justifyContent:"center"}}><HIGauge value={hi} size={140}/></div>
        <div style={{textAlign:"center",marginTop:4}}>
          <div style={{fontSize:15,fontWeight:700,fontFamily:rj}}>{e.t}</div>
          <div style={{display:"flex",gap:4,justifyContent:"center",marginTop:4}}><Badge color={T.tq}>{e.c}</Badge><Badge color={rcm.color}>{rcm.severity}</Badge></div>
        </div>
      </div>
      <div style={{padding:"8px 0"}}>{secs.map(s=><button key={s.i} onClick={()=>setSec(s.i)} style={{display:"flex",alignItems:"center",gap:6,width:"100%",textAlign:"left",border:"none",cursor:"pointer",padding:"8px 14px",fontSize:11,fontWeight:sec===s.i?700:400,fontFamily:sec===s.i?bc:"inherit",color:sec===s.i?T.tq:T.txM,background:sec===s.i?`${T.tq}08`:"transparent",borderLeft:sec===s.i?`2.5px solid ${T.tq}`:"2.5px solid transparent"}}><span style={{fontSize:13}}>{s.ic}</span>{s.l}</button>)}</div>
      <div style={{padding:"12px 14px",borderTop:`1px solid ${T.bd2}`,fontSize:10,fontFamily:mn,color:T.txH,lineHeight:1.8}}>
        <div>Eventos: {e.ev.toLocaleString()}</div><div>Horas: {fH(e.hrs)}h</div><div>MTTR: {e.mttr.toFixed(1)}h (P90:{e.p90}h)</div><div>MTBF: {fN(e.mtbf)}h</div><div>Disp: {e.disp}%</div><div>λ: {e.lam.toFixed(5)}/h</div><div>Plan/NoPlan: {e.pl}/{e.up}</div>
      </div>
    </div>

    <div style={{flex:1,padding:"20px 24px",minWidth:0}}>

      {sec==="diag"&&<div>
        <Sec sub={`${e.ev.toLocaleString()} detenciones · ${fH(e.hrs)} hrs · MTTR ${e.mttr.toFixed(1)}h · MTBF ${fN(e.mtbf)}h`}>{e.t} — Diagnóstico RCM II</Sec>
        <G cols={4}><KPI l="Health Index" v={hi} color={hiColor(hi)} ic="📊" s={hiLabel(hi)}/><KPI l="Disponibilidad" v={`${e.disp}%`} color={e.disp>=80?T.gn:e.disp>=60?T.am:T.rd} ic="⚡" s={`Target: >85%`}/><KPI l="MTBF" v={`${fN(e.mtbf)}h`} ic="📈" s="Entre fallas"/><KPI l="MTTR" v={`${e.mttr.toFixed(1)}h`} ic="🔧" s={`P90:${e.p90}h Máx:${e.mx}h`}/></G>

        <AccentCard color={rcm.color} style={{marginTop:16}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:24}}>{rcm.icon}</span><div>
            <div style={{fontSize:14,fontWeight:700,fontFamily:rj}}>Consecuencia RCM II: Categoría {rcm.cat} — {rcm.label}</div>
            <div style={{fontSize:12,color:T.txM,marginTop:4,lineHeight:1.6}}>{rcm.desc}</div>
          </div></div>
        </AccentCard>

        <AccentCard color={T.ac} style={{marginTop:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div style={{fontSize:13,fontWeight:700,fontFamily:rj,color:T.ac}}>Intervalo P-F</div>
              <div style={{display:"flex",alignItems:"center",gap:16,marginTop:6}}>
                <div><span style={{fontSize:28,fontWeight:700,fontFamily:rj}}>{pf.pfDays}</span><span style={{fontSize:12,color:T.txM}}> días</span></div>
                <div style={{fontSize:11,color:T.txM}}>Monitorear cada <strong>{pf.monFreq}d</strong></div>
                <div style={{fontSize:11,color:T.txM}}>{pf.evPer30d} ev/mes</div>
              </div>
            </div>
            <PFStageViz stage={pf.stage}/>
          </div>
          {pf.mods.length>0&&<div style={{marginTop:8,fontSize:10,color:T.txH,fontFamily:mn}}>{pf.mods.join(" · ")}</div>}
        </AccentCard>

        <Card style={{marginTop:12}}>
          <div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:6}}>Modo de falla dominante</div>
          <div style={{fontSize:16,fontWeight:700,color:T.ac,fontFamily:rj}}>{e.mf[0]?.n}</div>
          <div style={{fontSize:12,color:T.txM,marginTop:4}}>{e.mf[0]?.c.toLocaleString()} eventos ({(e.mf[0]?.c/e.ev*100).toFixed(1)}%) · {fH(e.mf[0]?.h||0)} hrs ({(e.mf[0]?.h/e.hrs*100).toFixed(1)}% tiempo perdido)</div>
          {e.mf[1]&&<div style={{fontSize:11,color:T.txH,marginTop:6}}>2°: {e.mf[1].n} — {e.mf[1].c.toLocaleString()} ev. · {fH(e.mf[1].h)} hrs</div>}
          {e.mf[2]&&<div style={{fontSize:11,color:T.txH,marginTop:2}}>3°: {e.mf[2].n} — {e.mf[2].c.toLocaleString()} ev.</div>}
        </Card>

        {e.cm&&e.cm.length>0&&<Card style={{marginTop:12}}><div style={{fontSize:12,fontWeight:700,fontFamily:rj,marginBottom:6}}>Comentarios de operación (muestra)</div>
          {e.cm.map((c,i)=><div key={i} style={{fontSize:11,color:T.txM,padding:"4px 0",borderBottom:i<e.cm.length-1?`1px solid ${T.bd2}`:"none",fontStyle:"italic"}}>"{c}"</div>)}</Card>}
      </div>}

      {sec==="tree"&&<div>
        <Sec sub="Análisis Pareto dual: por frecuencia (eventos) y por impacto (horas)">Árbol de fallas — {e.t}</Sec>
        <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:10}}>Pareto por frecuencia de eventos</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["#","Modo de falla","Eventos","% Total","Acum.","Horas","80/20"]}/>
            <tbody>{pareto.map((m,i)=><tr key={i} style={{borderBottom:`1px solid ${T.bd2}`,background:m.top80?`${T.tq}06`:""}}>
              <td style={{padding:"7px 10px",fontFamily:mn,color:T.txH}}>{i+1}</td>
              <td style={{padding:"7px 10px",fontWeight:m.top80?600:400}}>{m.n}</td>
              <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:600}}>{m.c.toLocaleString()}</td>
              <td style={{padding:"7px 10px"}}><div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:48,height:4,borderRadius:2,background:T.cr2}}><div style={{width:`${Math.min(m.pct,100)}%`,height:"100%",borderRadius:2,background:T.tq}}/></div><span style={{fontSize:9,fontFamily:mn}}>{m.pct}%</span></div></td>
              <td style={{padding:"7px 10px",fontFamily:mn,color:m.acum<=80?T.tq:T.txH,fontWeight:m.acum<=80?600:400}}>{m.acum}%</td>
              <td style={{padding:"7px 10px",fontFamily:mn,color:T.rd}}>{fH(m.h)}</td>
              <td style={{padding:"7px 10px"}}>{m.top80&&<Badge color={T.tq}>TOP 80%</Badge>}</td>
            </tr>)}</tbody>
          </table>
        </Card>

        <Card style={{marginTop:16}}><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:10}}>Pareto por impacto (horas perdidas)</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["#","Modo de falla","Horas","% Hrs","Acum.","Eventos","80/20"]}/>
            <tbody>{paretoH.map((m,i)=><tr key={i} style={{borderBottom:`1px solid ${T.bd2}`,background:m.top80H?`${T.rd}06`:""}}>
              <td style={{padding:"7px 10px",fontFamily:mn,color:T.txH}}>{i+1}</td>
              <td style={{padding:"7px 10px",fontWeight:m.top80H?600:400}}>{m.n}</td>
              <td style={{padding:"7px 10px",fontFamily:mn,fontWeight:600,color:T.rd}}>{fH(m.h)}</td>
              <td style={{padding:"7px 10px"}}><div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:48,height:4,borderRadius:2,background:T.cr2}}><div style={{width:`${Math.min(m.pctH,100)}%`,height:"100%",borderRadius:2,background:T.rd}}/></div><span style={{fontSize:9,fontFamily:mn}}>{m.pctH}%</span></div></td>
              <td style={{padding:"7px 10px",fontFamily:mn,color:m.acumH<=80?T.rd:T.txH}}>{m.acumH}%</td>
              <td style={{padding:"7px 10px",fontFamily:mn}}>{m.c.toLocaleString()}</td>
              <td style={{padding:"7px 10px"}}>{m.top80H&&<Badge color={T.rd}>TOP 80%</Badge>}</td>
            </tr>)}</tbody>
          </table>
        </Card>

        <G cols={2} mt={16}>
          <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Por eventos</div>
            <ResponsiveContainer width="100%" height={Math.max(150,e.mf.length*28)}><BarChart data={e.mf.slice(0,8)} layout="vertical" margin={{left:100}}><XAxis type="number" tick={{fontSize:9,fill:T.txM,fontFamily:mn}} axisLine={false}/><YAxis type="category" dataKey="n" tick={{fontSize:9}} axisLine={false} width={100} tickFormatter={v=>v.length>22?v.slice(0,22)+"…":v}/><TT/><Bar dataKey="c" fill={T.tq} radius={[0,4,4,0]} name="Eventos"/></BarChart></ResponsiveContainer>
          </Card>
          <Card><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Por horas perdidas</div>
            <ResponsiveContainer width="100%" height={Math.max(150,e.mf.length*28)}><BarChart data={[...e.mf].sort((a,b)=>b.h-a.h).slice(0,8)} layout="vertical" margin={{left:100}}><XAxis type="number" tick={{fontSize:9,fill:T.txM,fontFamily:mn}} axisLine={false} tickFormatter={v=>fH(v)}/><YAxis type="category" dataKey="n" tick={{fontSize:9}} axisLine={false} width={100} tickFormatter={v=>v.length>22?v.slice(0,22)+"…":v}/><TT formatter={v=>`${fH(v)} hrs`}/><Bar dataKey="h" fill={T.rd} radius={[0,4,4,0]} name="Horas" opacity={.8}/></BarChart></ResponsiveContainer>
          </Card>
        </G>

        <Card style={{marginTop:16}}><div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Tipos de detención</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["Tipo","Descripción","Eventos","Horas","% Ev."]}/>
            <tbody>{e.tp.map((t,i)=>{const desc={"DONP":"Detención Operacional No Programada","DDL":"Detención por Disponibilidad de Línea","MCM":"Mantención Correctiva Mecánica","MP":"Mantención Programada","DO":"Detención Operacional","MCI":"Mantención Correctiva Instrumentación","MCE":"Mantención Correctiva Eléctrica","DCE":"Detención Causa Externa"}[t.n]||t.n;return<tr key={i} style={{borderBottom:`1px solid ${T.bd2}`}}><td style={{padding:"7px 10px"}}><Badge color={CL[i%CL.length]}>{t.n}</Badge></td><td style={{padding:"7px 10px",color:T.txM}}>{desc}</td><td style={{padding:"7px 10px",fontFamily:mn}}>{t.c.toLocaleString()}</td><td style={{padding:"7px 10px",fontFamily:mn,color:T.rd}}>{fH(t.h)}</td><td style={{padding:"7px 10px",fontFamily:mn}}>{(t.c/e.ev*100).toFixed(1)}%</td></tr>})}</tbody>
          </table>
        </Card>
      </div>}

      {sec==="pf"&&<div>
        <Sec sub="Estimación P-F basada en frecuencia de fallas, disponibilidad y MTTR">Intervalo P-F — {e.t}</Sec>
        <AccentCard color={T.ac}>
          <G cols={2}>
            <div>
              <table style={{fontSize:12,lineHeight:2.2,width:"100%"}}>
                <tbody>
                  <tr><td style={{fontWeight:600,color:T.txM,width:"50%"}}>Etapa del defecto:</td><td><PFStageViz stage={pf.stage}/></td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>P-F estimado:</td><td style={{fontFamily:mn,fontWeight:700,fontSize:18,color:pf.pfDays<=7?T.rd:pf.pfDays<=30?T.am:T.tx}}>{pf.pfDays} días</td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>Frecuencia monitoreo:</td><td style={{fontFamily:mn}}>Cada {pf.monFreq} días (= P-F / 2)</td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>Eventos por mes:</td><td style={{fontFamily:mn}}>{pf.evPer30d}</td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>MTTR (P50/P90/Máx):</td><td style={{fontFamily:mn}}>{e.p50}h / {e.p90}h / {e.mx}h</td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>Tasa de falla (λ):</td><td style={{fontFamily:mn}}>{e.lam.toFixed(6)} fallas/hora</td></tr>
                  <tr><td style={{fontWeight:600,color:T.txM}}>MTBF:</td><td style={{fontFamily:mn}}>{e.mtbf.toFixed(1)} horas</td></tr>
                </tbody>
              </table>
              {pf.mods.length>0&&<div style={{marginTop:8}}><div style={{fontSize:10,fontWeight:700,fontFamily:bc,color:T.txM,marginBottom:4}}>MODIFICADORES APLICADOS:</div>{pf.mods.map((m,i)=><div key={i} style={{fontSize:10,color:T.am,fontFamily:mn,padding:"2px 0"}}>→ {m}</div>)}</div>}
            </div>
            <div>
              <div style={{fontSize:11,fontWeight:700,fontFamily:bc,color:T.txM,marginBottom:6}}>CURVA P-F</div>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={[{x:"P (detección)",y:100},{x:"",y:80},{x:"Hoy",y:Math.max(10,100-pf.stage*20)},{x:"",y:Math.max(5,60-pf.stage*15)},{x:"F (falla)",y:5}]}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.bd2}/><XAxis dataKey="x" tick={{fontSize:9,fontFamily:mn}} axisLine={false}/>
                  <YAxis tick={{fontSize:9,fontFamily:mn}} axisLine={false} domain={[0,100]} label={{value:"Condición %",angle:-90,position:"insideLeft",fontSize:9}}/>
                  <Area type="monotone" dataKey="y" stroke={T.rd} fill={`${T.rd}15`} strokeWidth={2}/>
                  <ReferenceLine y={30} stroke={T.ac} strokeDasharray="5 5" label={{value:"Intervención",fontSize:9,fill:T.ac}}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </G>
          <div style={{marginTop:12,fontSize:12,color:T.txM,lineHeight:1.7,padding:"12px 0 0",borderTop:`1px solid ${T.bd2}`}}>{pf.desc}</div>
        </AccentCard>
      </div>}

      {sec==="plan"&&<div>
        <Sec sub="Estrategias RCM II basadas en modo dominante, consecuencia y P-F">Plan de acción — {e.t}</Sec>
        {strategies.length>0?strategies.map((s,i)=><AccentCard key={i} color={CL[i%CL.length]} style={{marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
            <div style={{fontSize:15,fontWeight:700,fontFamily:rj}}>Prioridad {s.pri}: {s.task}</div>
            <div style={{display:"flex",gap:4}}><Badge color={CL[i%CL.length]}>{s.type}</Badge><Badge color={T.txM}>{s.freq}</Badge></div>
          </div>
          <div style={{fontSize:12,color:T.txM,lineHeight:1.7,marginBottom:8}}><strong style={{color:T.tx}}>Justificación:</strong> {s.just}</div>
          <div style={{fontSize:11,color:T.tq,fontStyle:"italic",marginBottom:10}}>{s.rcm}</div>
          {s.actions&&<div>
            <div style={{fontSize:10,fontWeight:700,fontFamily:bc,color:T.txM,marginBottom:4}}>ACCIONES ESPECÍFICAS:</div>
            {s.actions.map((a,j)=><div key={j} style={{fontSize:11,color:T.tx2,padding:"4px 0 4px 12px",borderLeft:`2px solid ${T.bd2}`,marginBottom:2}}>{j+1}. {a}</div>)}
          </div>}
        </AccentCard>):<Card style={{textAlign:"center",padding:40,color:T.txH}}>Aplicar programa de mantención estándar</Card>}
      </div>}

      {sec==="trend"&&<div>
        <Sec sub="Evolución mensual de eventos y horas perdidas">Tendencia — {e.t}</Sec>
        <Card>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={e.ms}><CartesianGrid strokeDasharray="3 3" stroke={T.bd2}/><XAxis dataKey="m" tick={{fontSize:8,fill:T.txM,fontFamily:mn}} axisLine={false} interval={Math.max(0,Math.floor(e.ms.length/12)-1)}/><YAxis yAxisId="h" tick={{fontSize:9,fill:T.txM,fontFamily:mn}} axisLine={false} tickFormatter={v=>fH(v)}/><YAxis yAxisId="n" orientation="right" tick={{fontSize:9,fill:T.txM,fontFamily:mn}} axisLine={false}/><TT/><Bar yAxisId="h" dataKey="h" fill={T.rd} radius={[3,3,0,0]} name="Horas" opacity={.7}/><Bar yAxisId="n" dataKey="n" fill={T.tq} radius={[3,3,0,0]} name="Eventos"/><Legend iconType="circle" wrapperStyle={{fontSize:10}}/></BarChart>
          </ResponsiveContainer>
        </Card>
        <Card style={{marginTop:16}}>
          <div style={{fontSize:13,fontWeight:700,fontFamily:rj,marginBottom:8}}>Datos mensuales</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><TH cols={["Mes","Eventos","Horas","Promedio/evento"]}/>
            <tbody>{e.ms.map((m,i)=><tr key={i} style={{borderBottom:`1px solid ${T.bd2}`}}><td style={{padding:"6px 10px",fontFamily:mn}}>{m.m}</td><td style={{padding:"6px 10px",fontFamily:mn}}>{m.n}</td><td style={{padding:"6px 10px",fontFamily:mn,color:m.h>100?T.rd:T.tx}}>{m.h.toFixed(1)}</td><td style={{padding:"6px 10px",fontFamily:mn,color:T.txM}}>{m.n>0?(m.h/m.n).toFixed(1):0}h</td></tr>)}</tbody>
          </table>
        </Card>
      </div>}
    </div>
  </div>;
}

// ═══ APP ═══
export default function App(){
  const [sel,setSel]=useState(null);
  return<div style={{minHeight:"100vh",background:T.bg}}>
    <div style={{background:T.nav,borderBottom:`1px solid ${T.nb}`,padding:"0 24px",height:48,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:"50%",background:T.ac}}/><span style={{fontSize:15,fontWeight:700,color:"#EAF5F2",fontFamily:rj,letterSpacing:"1px"}}>RAM AUDIT</span><span style={{fontSize:10,color:"#6A8880",fontFamily:bc,marginLeft:4}}>RCM II · PEBBLES & FASE 3</span></div>
      <div style={{display:"flex",alignItems:"center",gap:12}}><span style={{fontSize:9,color:T.ac,fontFamily:mn}}>{FL.ev.toLocaleString()} eventos · {FL.neq} equipos</span><span style={{fontSize:9,color:"#6A8880",fontFamily:mn}}>{FL.per}</span></div>
    </div>
    <div style={{maxWidth:1340,margin:"0 auto",padding:"20px"}}>{sel?<EquipoDiag equipo={sel} onBack={()=>setSel(null)}/>:<FleetStudy onSelect={setSel}/>}</div>
    <div style={{textAlign:"center",padding:"16px",fontSize:9,color:T.txH,fontFamily:mn}}>RAM Consulting · Diagnóstico Predictivo IA · RCM II · ISO 10816-3 · API 610</div>
  </div>;
}
