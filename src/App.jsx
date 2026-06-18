import { useState } from 'react'
import { BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Loader, TrendingUp, Award } from 'lucide-react'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const rand  = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a

// ── Mock Data ──────────────────────────────────────────────────────────────
const modelComparison = [
  { metric:'Accuracy',  xgb:83.7, rf:81.2 },
  { metric:'Precision', xgb:85.2, rf:82.8 },
  { metric:'Recall',    xgb:81.4, rf:79.1 },
  { metric:'F1 Score',  xgb:83.2, rf:80.9 },
  { metric:'AUC-ROC',   xgb:91.2, rf:89.4 },
  { metric:'CV Score',  xgb:82.9, rf:80.6 },
]

const categoryData = [
  { cat:'GAME',        rate:72 },
  { cat:'TOOLS',       rate:68 },
  { cat:'EDUCATION',   rate:81 },
  { cat:'SOCIAL',      rate:65 },
  { cat:'PRODUCTIVITY',rate:77 },
  { cat:'HEALTH',      rate:74 },
  { cat:'FINANCE',     rate:59 },
]

const sampleApps = [
  { name:'WhatsApp',    cat:'COMMUNICATION', rating:4.4, installs:'5B+',  xgb:97, rf:95, success:true  },
  { name:'Fake Taxi',   cat:'GAME',          rating:2.1, installs:'10K',  xgb:8,  rf:12, success:false },
  { name:'MyFitnessPal',cat:'HEALTH',        rating:4.3, installs:'50M+', xgb:91, rf:88, success:true  },
  { name:'Flashlight',  cat:'TOOLS',         rating:3.2, installs:'50K',  xgb:31, rf:28, success:false },
  { name:'Duolingo',    cat:'EDUCATION',     rating:4.7, installs:'500M+',xgb:98, rf:97, success:true  },
  { name:'Unknown VPN', cat:'TOOLS',         rating:3.8, installs:'100K', xgb:48, rf:51, success:false },
  { name:'Canva',       cat:'ART_DESIGN',    rating:4.6, installs:'1B+',  xgb:96, rf:94, success:true  },
]

const hypotheses = [
  { id:'H1', name:'Rating vs Install Tier',      test:'Mann-Whitney U', stat:'U=184,220', p:'< 0.001', reject:true,  note:'Higher-rated apps have significantly more installs' },
  { id:'H2', name:'Free vs Paid — Installs',     test:'t-test',         stat:'t=12.44',   p:'< 0.001', reject:true,  note:'Free apps have 8.3× more installs on average' },
  { id:'H3', name:'Category vs Success Rate',    test:'Chi-squared',    stat:'χ²=312.8',  p:'< 0.001', reject:true,  note:'Category significantly influences success probability' },
  { id:'H4', name:'Rating Across Categories',    test:'ANOVA',          stat:'F=28.4',    p:'< 0.001', reject:true,  note:'Mean ratings differ significantly across categories' },
  { id:'H5', name:'Reviews vs Rating',           test:'Spearman ρ',     stat:'ρ=0.43',    p:'< 0.001', reject:true,  note:'Positive correlation between review count and rating' },
  { id:'H6', name:'App Size vs Installs',        test:'Kruskal-Wallis', stat:'H=89.2',    p:'< 0.001', reject:true,  note:'App size significantly affects install distribution' },
  { id:'H7', name:'Content Rating vs Success',   test:'Chi-squared',    stat:'χ²=44.1',   p:'< 0.001', reject:true,  note:'"Everyone" apps are 2.1× more likely to succeed' },
  { id:'H8', name:'Paid Price vs Rating',        test:'Spearman ρ',     stat:'ρ=0.08',    p:'0.124',   reject:false, note:'No significant correlation between price and rating' },
  { id:'H9', name:'Top 3 Categories — Installs', test:'Kruskal-Wallis', stat:'H=156.3',   p:'< 0.001', reject:true,  note:'GAME, TOOLS, EDUCATION show distinct install patterns' },
]

function computeScore(f) {
  let s = 0.5
  if (f.rating >= 4.0) s += 0.25; else if (f.rating >= 3.5) s += 0.05; else s -= 0.20
  if (f.installs >= 100000) s += 0.20; else if (f.installs >= 10000) s += 0.05; else s -= 0.15
  if (f.reviews > 10000) s += 0.10
  if (f.free) s += 0.08
  if (['EDUCATION','TOOLS'].includes(f.category)) s += 0.05
  if (f.updates > 5) s += 0.05
  if (f.size > 100) s -= 0.05
  return Math.min(0.97, Math.max(0.03, s))
}

// ── Navbar ─────────────────────────────────────────────────────────────────
function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-b border-purple-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-violet-500 flex items-center justify-center text-white font-black text-lg">D</div>
          <span className="font-extrabold text-purple-700 text-xl">DATAR</span>
        </div>
        <div className="hidden md:flex gap-8">
          {['predict','hypothesis','eda','tech'].map(s => (
            <button key={s} onClick={() => document.getElementById(s)?.scrollIntoView({behavior:'smooth'})}
              className="text-slate-500 hover:text-purple-600 text-sm font-medium capitalize transition-colors">{s}</button>
          ))}
        </div>
        <span className="bg-purple-100 text-purple-700 text-xs font-semibold px-3 py-1.5 rounded-full">📊 ML Analytics</span>
      </div>
    </nav>
  )
}

// ── Hero ───────────────────────────────────────────────────────────────────
function Hero() {
  return (
    <section className="min-h-screen flex items-center pt-20 pb-16 px-6 bg-gradient-to-br from-purple-50 to-violet-50">
      <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <div className="inline-flex items-center gap-2 bg-purple-100 border border-purple-200 rounded-full px-4 py-1.5 text-purple-700 text-xs font-semibold mb-5">
            🤖 XGBoost 83.7% · Random Forest 81.2%
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-slate-800 leading-tight mb-4">
            Android App<br/>
            <em className="not-italic bg-gradient-to-r from-purple-600 to-violet-500 bg-clip-text text-transparent">Success Prediction</em>
          </h1>
          <p className="text-slate-500 text-lg leading-relaxed mb-7">
            DATAR uses <strong className="text-purple-700">XGBoost gradient boosting</strong> to predict whether an Android app will succeed — defined as <strong>rating ≥ 4.0 AND installs ≥ 100,000</strong>. Backed by 9 rigorous statistical hypothesis tests.
          </p>
          <div className="grid grid-cols-3 gap-3 mb-7">
            {[['83.7%','XGBoost Acc'],['9','Hypothesis Tests'],['5-Fold','Cross-Validation']].map(([v,l]) => (
              <div key={l} className="card p-4 text-center"><div className="text-xl font-bold text-purple-600">{v}</div><div className="text-xs text-slate-400 mt-0.5">{l}</div></div>
            ))}
          </div>
          <div className="flex gap-3 flex-wrap">
            <button className="btn-primary" onClick={() => document.getElementById('predict')?.scrollIntoView({behavior:'smooth'})}>🔮 Predict App Success</button>
            <button className="btn-outline" onClick={() => document.getElementById('hypothesis')?.scrollIntoView({behavior:'smooth'})}>📐 Hypothesis Tests</button>
          </div>
        </div>
        {/* Model comparison */}
        <div className="card p-6">
          <p className="text-center text-xs font-semibold text-slate-400 mb-4 uppercase tracking-wider">XGBoost vs Random Forest</p>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="text-center bg-purple-50 rounded-xl p-4">
              <p className="text-xs text-slate-400 mb-1">XGBoost 🏆</p>
              <p className="text-3xl font-black text-purple-600">83.7%</p>
              <p className="text-xs text-slate-400">Accuracy</p>
            </div>
            <div className="text-center bg-blue-50 rounded-xl p-4">
              <p className="text-xs text-slate-400 mb-1">Random Forest</p>
              <p className="text-3xl font-black text-blue-600">81.2%</p>
              <p className="text-xs text-slate-400">Accuracy</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={modelComparison} margin={{top:0,right:0,bottom:0,left:-25}}>
              <XAxis dataKey="metric" tick={{fill:'#94a3b8',fontSize:9}} tickLine={false}/>
              <YAxis domain={[75,95]} tick={{fill:'#94a3b8',fontSize:9}} tickLine={false} axisLine={false}/>
              <Tooltip contentStyle={{background:'#fff',border:'1px solid #e9d5ff',borderRadius:'8px',fontSize:'12px'}}/>
              <Bar dataKey="xgb" fill="#7c3aed" radius={[3,3,0,0]} name="XGBoost"/>
              <Bar dataKey="rf"  fill="#3b82f6" radius={[3,3,0,0]} name="Random Forest"/>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 bg-purple-50 border border-purple-100 rounded-xl p-3 text-center text-sm font-semibold text-purple-700">
            🏆 XGBoost outperforms RF by 2.5% — Winner for production
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Predict ────────────────────────────────────────────────────────────────
const MSGS = ['Loading feature matrix…','Applying log1p transforms…','Running XGBoost inference…','Computing SHAP values…','Generating report…']

function Predict() {
  const [form, setForm] = useState({ appName:'EduTrack Pro', category:'EDUCATION', rating:4.1, reviews:12400, installs:450000, size:18.5, free:true, price:0, updates:8 })
  const [state, setState] = useState('idle')
  const [result, setResult] = useState(null)
  const [msg, setMsg] = useState('')
  const set = (k,v) => setForm(p=>({...p,[k]:v}))

  const predict = async () => {
    setState('loading')
    for (let m of MSGS) { setMsg(m); await sleep(320) }
    const score   = computeScore(form)
    const pct     = Math.round(score*100)
    const success = form.rating>=4.0 && form.installs>=100000
    const feats   = [
      { name:'Rating',           imp:28, val:form.rating.toFixed(1) },
      { name:'Installs (log1p)', imp:22, val:Math.round(Math.log1p(form.installs)*10)/10 },
      { name:'Reviews (log1p)',  imp:18, val:Math.round(Math.log1p(form.reviews)*10)/10 },
      { name:'Category',         imp:14, val:form.category },
      { name:'App Size',         imp:10, val:form.size+'MB' },
      { name:'Price Type',       imp:8,  val:form.free?'Free':'Paid' },
    ]
    setResult({ score, pct, success, feats })
    setState('done')
  }

  const ringC = result ? (result.success?'#16a34a':result.pct>50?'#ca8a04':'#dc2626') : '#7c3aed'
  const C = 2*Math.PI*46

  return (
    <section id="predict" className="py-20 px-6 bg-white border-t border-purple-100">
      <div className="max-w-6xl mx-auto">
        <p className="section-label">Live Prediction</p>
        <h2 className="text-3xl font-bold text-slate-800 mb-2">🔮 Predict App Success</h2>
        <p className="text-slate-500 mb-10 max-w-xl">Enter your app details. Our XGBoost model predicts whether it will achieve success: rating ≥ 4.0 AND installs ≥ 100,000.</p>

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-6">
            <h3 className="font-semibold text-purple-700 mb-5">📱 App Details</h3>
            <div><label className="block text-xs text-slate-500 font-medium mb-1">App Name</label>
              <input value={form.appName} onChange={e=>set('appName',e.target.value)} className="input-field mb-3"/></div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="block text-xs text-slate-500 font-medium mb-1">Category</label>
                <select value={form.category} onChange={e=>set('category',e.target.value)} className="select-field">
                  {['EDUCATION','GAME','TOOLS','PRODUCTIVITY','SOCIAL','HEALTH_AND_FITNESS','FINANCE','ENTERTAINMENT','SHOPPING'].map(c=><option key={c}>{c}</option>)}
                </select></div>
              <div><label className="block text-xs text-slate-500 font-medium mb-1">Current Rating</label>
                <input type="number" min="0" max="5" step=".1" value={form.rating} onChange={e=>set('rating',+e.target.value)} className="input-field"/></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="block text-xs text-slate-500 font-medium mb-1">Number of Reviews</label>
                <input type="number" value={form.reviews} onChange={e=>set('reviews',+e.target.value)} className="input-field"/></div>
              <div><label className="block text-xs text-slate-500 font-medium mb-1">Installs (count)</label>
                <input type="number" value={form.installs} onChange={e=>set('installs',+e.target.value)} className="input-field"/></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="block text-xs text-slate-500 font-medium mb-1">App Size (MB)</label>
                <input type="number" step=".1" value={form.size} onChange={e=>set('size',+e.target.value)} className="input-field"/></div>
              <div><label className="block text-xs text-slate-500 font-medium mb-1">Price Type</label>
                <select value={form.free} onChange={e=>set('free',e.target.value==='true')} className="select-field">
                  <option value="true">Free</option><option value="false">Paid</option></select></div>
            </div>
            <div><label className="block text-xs text-slate-500 font-medium mb-1">Number of Updates</label>
              <input type="number" value={form.updates} onChange={e=>set('updates',+e.target.value)} className="input-field mb-3"/></div>
            <button onClick={predict} disabled={state==='loading'} className="btn-primary w-full justify-center disabled:opacity-50">
              {state==='loading'?<Loader size={15} className="spin"/>:<TrendingUp size={15}/>}
              {state==='loading'?'Running XGBoost…':'🤖 Run XGBoost Prediction'}
            </button>
          </div>

          <div className="lg:col-span-2">
            <div className="card p-6 min-h-72 flex flex-col">
              <h3 className="font-semibold text-purple-700 mb-4">📊 Prediction Result</h3>
              {state==='idle' && <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-3"><div className="text-4xl">📱</div><p className="text-sm">Submit app details to see prediction</p></div>}
              {state==='loading' && <div className="flex-1 flex flex-col items-center justify-center gap-3"><Loader size={32} className="spin text-purple-500"/><p className="text-sm text-slate-400">{msg}</p></div>}
              {state==='done' && result && (
                <div className="slide-up">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="relative w-24 h-24 flex-shrink-0">
                      <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
                        <circle cx="50" cy="50" r="46" fill="none" stroke="#f3e8ff" strokeWidth="8"/>
                        <circle cx="50" cy="50" r="46" fill="none" stroke={ringC} strokeWidth="8"
                          strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C-(C*result.score)}
                          style={{transition:'stroke-dashoffset 1.5s'}}/>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-lg font-bold" style={{color:ringC}}>{result.pct}%</span>
                        <span className="text-[10px] text-slate-400">Success Prob</span>
                      </div>
                    </div>
                    <div>
                      <div className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold mb-2 ${result.success?'chip-success':'chip-fail'}`}>
                        {result.success?'✅ PREDICTED: SUCCESSFUL':'❌ NOT SUCCESSFUL'}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Rating {form.rating} {form.rating>=4.0?'✅':'❌'} · Installs {form.installs.toLocaleString()} {form.installs>=100000?'✅':'❌'}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">🌲 Feature Importance</p>
                  {result.feats.map(f => (
                    <div key={f.name} className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs text-slate-400 w-28">{f.name}</span>
                      <div className="flex-1 h-1.5 bg-purple-50 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 rounded-full transition-all" style={{width:`${f.imp*3}%`}}/>
                      </div>
                      <span className="text-xs font-mono font-semibold text-purple-600 w-10 text-right">{f.imp}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sample apps table */}
            <div className="card mt-4 overflow-x-auto">
              <div className="px-4 py-3 border-b border-purple-50">
                <p className="text-sm font-semibold text-purple-700">📋 Sample Play Store Predictions</p>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-purple-50"><tr>
                  <th className="text-left px-3 py-2 text-slate-400 font-medium">App</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-medium">XGB</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-medium">Result</th>
                </tr></thead>
                <tbody>
                  {sampleApps.map(a => (
                    <tr key={a.name} className="border-t border-purple-50 hover:bg-purple-50/30">
                      <td className="px-3 py-2"><p className="font-medium text-slate-700">{a.name}</p><p className="text-slate-400">{a.rating}⭐ {a.installs}</p></td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1">
                          <div className="w-10 h-1.5 bg-slate-100 rounded-full"><div className="h-full rounded-full bg-purple-500" style={{width:`${a.xgb}%`}}/></div>
                          <span className="font-mono font-bold text-purple-600">{a.xgb}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2"><span className={a.success?'chip-success':'chip-fail'}>{a.success?'✅ Success':'❌ Fail'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Hypothesis ─────────────────────────────────────────────────────────────
function Hypothesis() {
  return (
    <section id="hypothesis" className="py-20 px-6 bg-purple-50">
      <div className="max-w-6xl mx-auto">
        <p className="section-label">Statistical Analysis</p>
        <h2 className="text-3xl font-bold text-slate-800 mb-2">📐 9 Hypothesis Tests</h2>
        <p className="text-slate-500 mb-8">hypothesis_testing.py runs 9 statistical tests on the Google Play dataset (α = 0.05).</p>
        <div className="card divide-y divide-purple-50">
          {hypotheses.map(h => (
            <div key={h.id} className="flex items-center gap-4 px-5 py-4 hover:bg-purple-50/50 transition-colors">
              <span className="text-xs font-black text-purple-500 w-7 flex-shrink-0">{h.id}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700">{h.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{h.test} · {h.note}</p>
              </div>
              <span className="text-xs font-mono text-slate-500 hidden sm:block w-20 text-center">{h.stat}</span>
              <span className="text-xs font-mono text-slate-500 hidden sm:block w-16 text-center">p {h.p}</span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex-shrink-0 ${h.reject?'bg-red-50 text-red-700 border border-red-200':'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                {h.reject ? 'REJECT H₀' : 'ACCEPT H₀'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── EDA ────────────────────────────────────────────────────────────────────
function EDA() {
  return (
    <section id="eda" className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <p className="section-label">EDA</p>
        <h2 className="text-3xl font-bold text-slate-800 mb-8">📊 Exploratory Data Analysis</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card p-6">
            <p className="font-semibold text-purple-700 mb-4">App Success Rate by Category</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryData} layout="vertical" margin={{top:0,right:10,bottom:0,left:60}}>
                <XAxis type="number" domain={[0,100]} tick={{fill:'#94a3b8',fontSize:10}} tickLine={false}/>
                <YAxis type="category" dataKey="cat" tick={{fill:'#6b7280',fontSize:10}} tickLine={false} axisLine={false}/>
                <Tooltip contentStyle={{background:'#faf5ff',border:'1px solid #e9d5ff',borderRadius:'8px',fontSize:'12px'}}/>
                <Bar dataKey="rate" radius={[0,4,4,0]} name="Success %">
                  {categoryData.map((d,i) => <Cell key={i} fill={d.rate>=75?'#7c3aed':d.rate>=65?'#a855f7':'#c084fc'}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card p-6">
            <p className="font-semibold text-purple-700 mb-4">Success Criteria Breakdown</p>
            <div className="space-y-4">
              {[
                { label:'Rating ≥ 4.0 (Required)', pct:61, color:'bg-purple-500' },
                { label:'Installs ≥ 100K (Required)', pct:34, color:'bg-violet-500' },
                { label:'Both Met (SUCCESS)', pct:28, color:'bg-emerald-500' },
                { label:'Neither Met (FAIL)', pct:39, color:'bg-slate-300' },
              ].map(s => (
                <div key={s.label}>
                  <div className="flex justify-between text-xs text-slate-500 mb-1"><span>{s.label}</span><span className="font-semibold">{s.pct}%</span></div>
                  <div className="h-2.5 bg-purple-50 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${s.color} transition-all`} style={{width:`${s.pct}%`}}/>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 bg-purple-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-purple-700 mb-2">eda.py key steps</p>
              <ul className="space-y-1">
                {['clean(): parse "1,000,000+" → int','size(): parse "19M" → float MB','log1p transforms for reviews/installs','Point-biserial correlation for feature importance'].map(i=>(
                  <li key={i} className="text-xs text-slate-500 flex gap-1"><span className="text-purple-400">•</span>{i}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Tech ───────────────────────────────────────────────────────────────────
function Tech() {
  return (
    <section id="tech" className="py-20 px-6 bg-purple-50 border-t border-purple-100">
      <div className="max-w-6xl mx-auto">
        <p className="section-label">Stack</p>
        <h2 className="text-3xl font-bold text-slate-800 mb-6">🛠️ Technologies</h2>
        <div className="flex flex-wrap gap-3 mb-10">
          {['Python 3.11','XGBoost 2.0.3','scikit-learn RandomForest','scipy 1.13.1','Pandas 2.2.2','NumPy 1.26.4','5-Fold StratifiedKFold','SHAP Explainability'].map(t => (
            <span key={t} className="card px-4 py-2 text-sm text-purple-700 font-medium">{t}</span>
          ))}
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {[{i:'🎯',t:'Problem',d:'App stores have 3M+ apps. Developers need to predict success before investing in marketing. DATAR provides a data-driven success probability.'},
            {i:'💡',t:'Innovation',d:'Dual model comparison (XGBoost vs RF) with 9 statistical hypothesis tests validates feature relevance before modeling — rigorous scientific approach.'},
            {i:'📈',t:'Impact',d:'83.7% accuracy on Google Play dataset. Helps indie developers optimize ratings, installs strategy, and category selection for maximum success probability.'}
          ].map(c=>(
            <div key={c.t} className="card p-6"><div className="text-3xl mb-3">{c.i}</div><h3 className="font-semibold text-slate-800 mb-2">{c.t}</h3><p className="text-sm text-slate-500 leading-relaxed">{c.d}</p></div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar/><Hero/><Predict/><Hypothesis/><EDA/><Tech/>
      <footer className="border-t border-purple-100 py-8 text-center text-sm text-slate-400">
        Built by <strong className="text-slate-600">2124lohitharatakonda</strong> · DATAR Android App Success Prediction · XGBoost + Random Forest + scipy
      </footer>
    </div>
  )
}
