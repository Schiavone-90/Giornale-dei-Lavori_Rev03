import React, { useState, useRef, useEffect, useCallback } from "react";

// --- CONFIGURAZIONE DATABASE ---
const SUPABASE_URL = "https://urufyzjaodhclbptpoxc.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVydWZ5emphb2RoY2xicHRwb3hjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3MDgyNjYsImV4cCI6MjA5MzI4NDI2Nn0.ZY-rHey4EKoyehhp56FeY-ZFFxrZugF2qViYv4ohf5k";
const H = { "Content-Type":"application/json", "apikey":SUPABASE_KEY, "Authorization":`Bearer ${SUPABASE_KEY}`, "Prefer":"resolution=merge-duplicates" };

async function dbGet(table) { const r=await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*`,{headers:H}); return r.ok?r.json():[]; }
async function dbUpsert(table,row) { await fetch(`${SUPABASE_URL}/rest/v1/${table}`,{method:"POST",headers:H,body:JSON.stringify(row)}); }
async function dbDelete(table,id) { await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`,{method:"DELETE",headers:H}); }

// --- COSTANTI ---
const ROLES={DL:"dl",IMPRESA:"impresa"};
const PASS={dl:"Dl01",impresa:"Impresa01"};
const genId=()=>Math.random().toString(36).slice(2,10);
const today=()=>new Date().toISOString().slice(0,10);
const QUALIFICHE=["Operaio comune","Operaio specializzato","Caposquadra","Gruista","Carpentiere","Ferraiolo","Muratore","Elettricista","Idraulico","Topografo"];
const TIPI_MEZZO=["Escavatore","Gru","Camion","Bobcat/Minipala","Autocarro","Dumper","Betoniera","Pompa calcestruzzo","Compressore","Rullo compattatore","Piattaforma aerea","Carrello elevatore","Trattore","Motopompa","Altro"];
const VISITATORI=["DL","RUP","Collaudatore","Coordinatore Sicurezza (CSE)","Ispettorato del Lavoro","Tecnici Enti Erogatori","Altro"];
const ESITI=["Positivo","Positivo con riserve","Negativo/Sospensione"];
const METEO_OPTIONS=["Sereno","Parzialmente nuvoloso","Nuvoloso","Pioggia leggera","Pioggia intensa","Temporale","Neve","Nebbia","Vento forte"];

// --- STILI GLOBALI OTTIMIZZATI PER MOBILE ---
const theme = {
  primary: "#185FA5",
  danger: "#d32f2f",
  bg: "#f0f2f5",
  cardBg: "#ffffff",
  border: "#dcdfe6",
  text: "#303133",
  textSec: "#606266",
  radius: "12px"
};

export default function App() {
  const [role,setRole]=useState(null);
  const [view,setView]=useState("login");
  const [cantieri,setCantieri]=useState([]);
  const [imprese,setImprese]=useState([]);
  const [giornali,setGiornali]=useState([]);
  const [impostazioni,setImpostazioni]=useState({firmaDLImmagine:null,firmeImprese:[]});
  const [cantiereId,setCantiereId]=useState(null);
  const [giornaleId,setGiornaleId]=useState(null);
  const [loading,setLoading]=useState(false);

  const loadAll=useCallback(async()=>{
    setLoading(true);
    const [c,i,g,imp]=await Promise.all([dbGet("cantieri"),dbGet("imprese"),dbGet("giornali"),dbGet("impostazioni")]);
    setCantieri(c.map(x=>({id:x.id,...x.data})));
    setImprese(i.map(x=>({id:x.id,...x.data})));
    setGiornali(g.map(x=>({id:x.id,cantiere_id:x.cantiere_id,...x.data})));
    const s=imp.find(x=>x.id==="global");
    if(s) setImpostazioni({firmaDLImmagine:null,firmeImprese:[],...s.data});
    setLoading(false);
  },[]);

  useEffect(()=>{if(role)loadAll();},[role,loadAll]);

  const saveCantiere=async(c)=>{await dbUpsert("cantieri",{id:c.id,data:c});await loadAll();};
  const delCantiere=async(id)=>{await dbDelete("cantieri",id);await loadAll();};
  const saveImpresa=async(i)=>{await dbUpsert("imprese",{id:i.id,data:i});await loadAll();};
  const delImpresa=async(id)=>{await dbDelete("imprese",id);await loadAll();};
  const saveGiornale=async(g)=>{await dbUpsert("giornali",{id:g.id,cantiere_id:g.cantiereId,data:g});await loadAll();};
  const delGiornale=async(id)=>{await dbDelete("giornali",id);setGiornaleId(null);await loadAll();};
  const saveImpostazioni=async(imp)=>{setImpostazioni(imp);await dbUpsert("impostazioni",{id:"global",data:imp});};

  const nav=(v)=>setView(v);
  const cantiere=cantieri.find(c=>c.id===cantiereId);
  const giornale=giornali.find(g=>g.id===giornaleId);
  const cantiereGiornali=giornali.filter(g=>g.cantiereId===cantiereId);
  const firmaImpresaPrecaricata=(impostazioni.firmeImprese||[]).find(f=>f.impresaNome===cantiere?.impresa)?.immagine||null;

  if(view==="login") return <LoginScreen onLogin={(r)=>{setRole(r);nav("cantieri");}}/>;

  const Header=({title,back,extra})=>(
    <div style={{display:"flex",alignItems:"center",gap:10,padding:"12px 16px",borderBottom:`1px solid ${theme.border}`,background:theme.cardBg,position:"sticky",top:0,zIndex:100}}>
      {back&&<button onClick={()=>nav(back)} style={btnIcon}>←</button>}
      <span style={{fontWeight:600,fontSize:16,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{title}</span>
      {extra}
      <span style={{fontSize:10,color:theme.textSec,background:theme.bg,padding:"3px 8px",borderRadius:20,border:`1px solid ${theme.border}`}}>{role==="dl"?"DL":"Impresa"}</span>
      <button onClick={()=>{setRole(null);nav("login");}} style={{...btnIcon,fontSize:18}}>🚪</button>
    </div>
  );

  // --- VISTE PRINCIPALI ---
  if(view==="cantieri") return (
    <div style={pageWrap}>
      <Header title="Cantieri"/>
      <div style={{padding:16}}>
        {role===ROLES.DL&&<DashedBtn onClick={()=>nav("nuovo_cantiere")}>+ Crea Nuovo Cantiere</DashedBtn>}
        {loading && <Empty>Caricamento dati...</Empty>}
        {cantieri.map(c=>(
          <div key={c.id} onClick={()=>{setCantiereId(c.id);nav("dashboard");}} style={cardClickable}>
            <div style={{fontWeight:600,fontSize:16,color:theme.primary}}>{c.oggetto||"Senza Nome"}</div>
            <div style={{fontSize:13,color:theme.textSec,marginTop:4}}>{c.stazione}</div>
            <div style={{fontSize:11,color:"#909399",marginTop:6,display:"flex",justifyContent:"space-between"}}>
               <span>📍 {c.luogo||"N/D"}</span>
               <span>📄 {giornali.filter(g=>g.cantiereId===c.id).length} giornali</span>
            </div>
          </div>
        ))}
        {role===ROLES.DL&&<>
          <div style={{marginTop:20,display:"flex",flexDirection:"column",gap:10}}>
            <SecBtn onClick={()=>nav("imprese")}>🏢 Gestione Anagrafica Imprese</SecBtn>
            <SecBtn onClick={()=>nav("impostazioni_firma")}>✍️ Impostazioni Firme</SecBtn>
          </div>
        </>}
      </div>
    </div>
  );

  if(view==="nuovo_cantiere") return <FormCantiere imprese={imprese} onSave={async c=>{await saveCantiere({...c,id:genId()});nav("cantieri");}} onCancel={()=>nav("cantieri")}/>;
  if(view==="modifica_cantiere") return <FormCantiere imprese={imprese} initial={cantiere} onSave={async c=>{await saveCantiere({...cantiere,...c});nav("dashboard");}} onCancel={()=>nav("dashboard")}/>;
  if(view==="imprese") return <ImpreseScreen imprese={imprese} onSave={saveImpresa} onDel={delImpresa} onBack={()=>nav("cantieri")}/>;
  if(view==="impostazioni_firma") return <ImpostazioniFirma impostazioni={impostazioni} imprese={imprese} onSave={saveImpostazioni} onBack={()=>nav("cantieri")}/>;

  if(view==="dashboard"&&cantiere) return (
    <div style={pageWrap}>
      <Header title={cantiere.oggetto} back="cantieri"/>
      <div style={{padding:16}}>
        <Card>
          <SectionTitle>Dettagli Progetto</SectionTitle>
          <Row label="Stazione" value={cantiere.stazione}/>
          <Row label="RUP" value={cantiere.rup}/>
          <Row label="D.L." value={cantiere.dl}/>
          <Row label="Impresa" value={cantiere.impresa}/>
          <Row label="CIG/CUP" value={`${cantiere.cig || "-"} / ${cantiere.cup || "-"}`}/>
        </Card>
        {role===ROLES.DL&&<SecBtn onClick={()=>nav("modifica_cantiere")} style={{marginBottom:12}}>✏️ Modifica Cantiere</SecBtn>}
        <PrimBtn onClick={()=>nav("lista_giornali")}>📂 Visualizza Giornali ({cantiereGiornali.length})</PrimBtn>
        {role===ROLES.DL&&<PrimBtn onClick={()=>nav("nuovo_giornale")} style={{marginTop:12,background:"#2ecc71"}}>+ Nuovo Giornale del Giorno</PrimBtn>}
        {role===ROLES.DL&&<button onClick={async()=>{if(window.confirm("Eliminare il cantiere?")){await delCantiere(cantiere.id);nav("cantieri");}}} style={{marginTop:24,background:"none",border:"none",color:theme.danger,width:"100%",fontSize:13}}>Elimina cantiere definitivamente</button>}
      </div>
    </div>
  );

  if(view==="lista_giornali") return (
    <div style={pageWrap}>
      <Header title="Elenco Giornali" back="dashboard"/>
      <div style={{padding:16}}>
        {[...cantiereGiornali].reverse().map(g=>(
          <div key={g.id} onClick={()=>{setGiornaleId(g.id);nav("view_giornale");}} style={cardClickable}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
               <span style={{fontWeight:600}}>Giornale n. {g.numero}</span>
               <span style={{fontSize:12,color:theme.textSec}}>{g.data}</span>
            </div>
            <div style={{display:"flex",gap:6,marginTop:8}}>
              {g.firmaDL ? <Badge color="blue">DL ✓</Badge> : <Badge color="amber">DL ⏳</Badge>}
              {g.firmaImpresa ? <Badge color="green">IMP ✓</Badge> : <Badge color="amber">IMP ⏳</Badge>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if(view==="nuovo_giornale") return <GiornaleForm cantiere={cantiere} imprese={imprese} numero={cantiereGiornali.length+1} onSave={async g=>{await saveGiornale({...g,id:genId(),cantiereId});nav("lista_giornali");}} onCancel={()=>nav("lista_giornali")}/>;
  if(view==="modifica_giornale"&&giornale) return <GiornaleForm cantiere={cantiere} imprese={imprese} initial={giornale} onSave={async g=>{await saveGiornale({...giornale,...g,firmaDL:null});nav("view_giornale");}} onCancel={()=>nav("view_giornale")}/>;
  if(view==="view_giornale"&&giornale) return <ViewGiornale g={giornale} cantiere={cantiere} role={role} impostazioni={impostazioni} firmaImpresaPrecaricata={firmaImpresaPrecaricata} onBack={()=>nav("lista_giornali")} onModifica={()=>nav("modifica_giornale")} onUpdate={async patch=>{await saveGiornale({...giornale,...patch});await loadAll();}} onDelete={async(id)=>{await delGiornale(id);nav("lista_giornali");}}/>;

  return null;
}

// ── COMPONENTI UI OTTIMIZZATI ──

function LoginScreen({onLogin}) {
  const [sel,setSel]=useState(null);const [pwd,setPwd]=useState("");const [err,setErr]=useState("");
  const doLogin=()=>{if(!sel)return setErr("Seleziona ruolo");if(pwd!==PASS[sel])return setErr("Password errata");onLogin(sel);};
  return (
    <div style={{minHeight:"100vh",background:theme.primary,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#fff",padding:24,borderRadius:theme.radius,width:"100%",maxWidth:400,boxShadow:"0 10px 25px rgba(0,0,0,0.2)"}}>
        <h2 style={{textAlign:"center",marginBottom:20}}>Giornale Lavori</h2>
        <div style={{display:"flex",gap:10,marginBottom:20}}>
          {[{k:"dl",l:"D.L."},{k:"impresa",l:"Impresa"}].map(({k,l})=>(
            <button key={k} onClick={()=>setSel(k)} style={{flex:1,padding:12,borderRadius:8,border:`1px solid ${sel===k?theme.primary:theme.border}`,background:sel===k?theme.primary:"#fff",color:sel===k?"#fff":theme.text,fontWeight:600}}>{l}</button>
          ))}
        </div>
        <input type="password" placeholder="Password Accesso" value={pwd} onChange={e=>setPwd(e.target.value)} style={{width:"100%",padding:14,borderRadius:8,border:`1px solid ${theme.border}`,marginBottom:10,fontSize:16}}/>
        {err&&<div style={{color:theme.danger,fontSize:13,marginBottom:10,textAlign:"center"}}>{err}</div>}
        <PrimBtn onClick={doLogin}>Entra nell'App</PrimBtn>
      </div>
    </div>
  );
}

function FormCantiere({initial={}, imprese=[], onSave, onCancel}) {
  const [f,setF]=useState({oggetto:"",stazione:"",rup:"",dl:"",impresa:initial.impresa||"",cig:"",cup:"",luogo:"",...initial});
  return (
    <div style={pageWrap}>
      <div style={{padding:16}}>
        <h3 style={{marginBottom:16}}>{initial.id?"Modifica":"Nuovo"} Cantiere</h3>
        <Field label="Oggetto del lavoro"><input value={f.oggetto} onChange={e=>setF({...f,oggetto:e.target.value})} style={inputStyle}/></Field>
        <Field label="Stazione Appaltante"><input value={f.stazione} onChange={e=>setF({...f,stazione:e.target.value})} style={inputStyle}/></Field>
        <Field label="Impresa Esecutrice">
          <select value={f.impresa} onChange={e=>setF({...f,impresa:e.target.value})} style={inputStyle}>
            <option value="">Seleziona Impresa...</option>
            {imprese.map(i=><option key={i.id} value={i.nome}>{i.nome}</option>)}
          </select>
        </Field>
        <Field label="CIG"><input value={f.cig} onChange={e=>setF({...f,cig:e.target.value})} style={inputStyle}/></Field>
        <Field label="Luogo"><input value={f.luogo} onChange={e=>setF({...f,luogo:e.target.value})} style={inputStyle}/></Field>
        <div style={{display:"flex",gap:10,marginTop:20}}>
          <SecBtn onClick={onCancel} style={{flex:1}}>Annulla</SecBtn>
          <PrimBtn onClick={()=>onSave(f)} style={{flex:2}}>Salva Cantiere</PrimBtn>
        </div>
      </div>
    </div>
  );
}

function ViewGiornale({g,cantiere,role,impostazioni,firmaImpresaPrecaricata,onBack,onModifica,onUpdate,onDelete}) {
  const [tab,setTab]=useState("riepilogo");
  const isDL=role===ROLES.DL;
  const canEdit=isDL && !g.firmaImpresa;
  
  return (
    <div style={pageWrap}>
      <Header title={`N. ${g.numero} - ${g.data}`} back="lista_giornali" extra={
        <button onClick={()=>{if(window.confirm("Eliminare?"))onDelete(g.id)}} style={{background:"none",border:"none",fontSize:18}}>🗑️</button>
      }/>
      <div style={{display:"flex",gap:8,padding:"8px 16px",overflowX:"auto",background:"#fff",borderBottom:`1px solid ${theme.border}`}}>
        {["riepilogo","operai","mezzi","firme"].map(t=>(
          <button key={t} onClick={()=>setTab(t)} style={{padding:"6px 12px",borderRadius:20,border:"none",background:tab===t?theme.primary:theme.bg,color:tab===t?"#fff":theme.textSec,whiteSpace:"nowrap",fontSize:13,fontWeight:600}}>{t.toUpperCase()}</button>
        ))}
      </div>
      <div style={{padding:16}}>
        {tab==="riepilogo"&&<>
          <Card><SectionTitle>Lavorazioni</SectionTitle><p style={{fontSize:14,whiteSpace:"pre-wrap"}}>{g.lavorazioni || "Nessuna nota."}</p></Card>
          <Card><SectionTitle>Meteo</SectionTitle><div style={{fontSize:14}}>☁️ {g.meteo} | 🌡️ {g.tempMin}°C / {g.tempMax}°C</div></Card>
          {canEdit&&<SecBtn onClick={onModifica}>✏️ Modifica Giornale</SecBtn>}
        </>}
        
        {tab==="operai"&&<Card><SectionTitle>Personale</SectionTitle>{g.operaiPresenti?.map(o=><div key={o.id} style={{padding:"8px 0",borderBottom:`1px solid ${theme.bg}`,display:"flex",justifyContent:"space-between"}}><span>{o.nome}</span><b>{o.ore}h</b></div>)}</Card>}
        
        {tab==="firme"&&<>
          <Card>
            <SectionTitle>Firma D.L.</SectionTitle>
            {g.firmaDL ? <img src={g.firmaDL} style={{width:"100%",maxHeight:100,objectFit:"contain"}}/> : 
              (isDL ? <PrimBtn onClick={()=>onUpdate({firmaDL:impostazioni.firmaDLImmagine})}>Apponi Firma</PrimBtn> : <span>In attesa...</span>)}
          </Card>
          <Card>
            <SectionTitle>Firma Impresa</SectionTitle>
            {g.firmaImpresa ? <img src={g.firmaImpresa} style={{width:"100%",maxHeight:100,objectFit:"contain"}}/> : 
              (!isDL && g.firmaDL ? <PrimBtn onClick={()=>onUpdate({firmaImpresa:firmaImpresaPrecaricata})}>Apponi Firma</PrimBtn> : <span>{g.firmaDL ? "In attesa..." : "Attesa firma DL"}</span>)}
          </Card>
        </>}
      </div>
    </div>
  );
}

// ── COMPONENTI BASE ──
const pageWrap={minHeight:"100vh",background:theme.bg,color:theme.text,paddingBottom:40};
const card={background:theme.cardBg,borderRadius:theme.radius,padding:16,marginBottom:16,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:`1px solid ${theme.border}`};
const cardClickable={...card,cursor:"pointer",display:"block",width:"100%",textAlign:"left"};
const inputStyle={width:"100%",padding:12,borderRadius:8,border:`1px solid ${theme.border}`,fontSize:16,boxSizing:"border-box",background:"#fff"};
const btnIcon={background:"none",border:"none",fontSize:20,cursor:"pointer",padding:5};

function PrimBtn({onClick,children,style}){return <button onClick={onClick} style={{width:"100%",padding:"14px",borderRadius:8,background:theme.primary,color:"#fff",border:"none",cursor:"pointer",fontSize:15,fontWeight:600,...style}}>{children}</button>;}
function SecBtn({onClick,children,style}){return <button onClick={onClick} style={{width:"100%",padding:"12px",borderRadius:8,background:"#fff",color:theme.text,border:`1px solid ${theme.border}`,cursor:"pointer",fontSize:14,fontWeight:600,...style}}>{children}</button>;}
function DashedBtn({onClick,children}){return <button onClick={onClick} style={{width:"100%",padding:"16px",borderRadius:theme.radius,border:`2px dashed ${theme.border}`,background:"#fff",color:theme.textSec,cursor:"pointer",fontSize:14,fontWeight:600,marginBottom:16}}>{children}</button>;}
function Field({label,children}){return <div style={{marginBottom:14}}><label style={{fontSize:13,fontWeight:600,color:theme.textSec,display:"block",marginBottom:6}}>{label}</label>{children}</div>;}
function SectionTitle({children}){return <div style={{fontSize:11,fontWeight:700,color:theme.primary,textTransform:"uppercase",marginBottom:10,letterSpacing:0.5}}>{children}</div>;}
function Row({label,value}){return <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,fontSize:14}}><span style={{color:theme.textSec}}>{label}</span><span style={{fontWeight:600,textAlign:"right"}}>{value || "-"}</span></div>;}
function Badge({color,children}){
  const styles={green:{bg:"#e1f3d8",c:"#67c23a"},amber:{bg:"#fdf6ec",c:"#e6a23c"},blue:{bg:"#ecf5ff",c:"#409eff"}};
  const s=styles[color]||styles.blue;
  return <span style={{fontSize:10,padding:"3px 8px",borderRadius:4,background:s.bg,color:s.c,fontWeight:700,textTransform:"uppercase"}}>{children}</span>;
}
function Empty({children}){return <div style={{textAlign:"center",padding:40,color:theme.textSec,fontSize:14}}>{children}</div>;}

// --- SCRIPT PER ANAGRAFICA (Identico al precedente ma con stile mobile) ---
function ImpreseScreen({imprese,onSave,onDel,onBack}) {
    const [nome,setNome]=useState("");
    return (
      <div style={pageWrap}>
        <Header title="Anagrafica Imprese" back="cantieri"/>
        <div style={{padding:16}}>
          <div style={{display:"flex",gap:8,marginBottom:20}}>
            <input value={nome} onChange={e=>setNome(e.target.value)} placeholder="Nome Nuova Impresa" style={{...inputStyle,flex:1}}/>
            <button onClick={()=>{if(nome)onSave({id:genId(),nome,operai:[],mezzi:[]});setNome("")}} style={{padding:"0 20px",background:theme.primary,color:"#fff",border:"none",borderRadius:8,fontSize:20}}>+</button>
          </div>
          {imprese.map(i=>(
            <div key={i.id} style={card}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontWeight:600}}>{i.nome}</span>
                <button onClick={()=>onDel(i.id)} style={{color:theme.danger,background:"none",border:"none"}}>Elimina</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
}

// Nota: GiornaleForm, ImpostazioniFirma e AnagraficaImpresa andrebbero aggiornati seguendo questo stile mobile
// (Pulsanti grandi 44px, Input con font 16px per evitare lo zoom automatico di iOS).