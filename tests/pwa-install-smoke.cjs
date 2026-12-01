const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript')
const source=ts.transpileModule(fs.readFileSync('src/components/IosPwaPrompt.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText
function setup(ua,installed=false){
 const state=[],refs=[],events={};let index=0,effects=[],prompts=0,opens=0
 const jsx=(type,props)=>({type,props})
 const react={useState(v){const i=index++;if(!(i in state))state[i]=v;return[state[i],v=>state[i]=v]},useRef(){const i=index++;return refs[i]??={current:{showModal(){opens++},close(){}}}},useEffect(fn){effects.push(fn)}}
 const context={exports:{},require(n){return n==='react'?react:n==='react/jsx-runtime'?{jsx,jsxs:jsx}:{default:{}}},window:{matchMedia:()=>({matches:installed,addEventListener(){},removeEventListener(){}}),addEventListener(n,fn){events[n]=fn},removeEventListener(){}},navigator:{userAgent:ua,platform:'',maxTouchPoints:0,standalone:installed},sessionStorage:{getItem(){return null},setItem(){}}}
 vm.runInNewContext(source,context)
 const render=()=>{index=0;effects=[];return context.exports.default()}
 render();effects.forEach(fn=>fn());
 const nodes=n=>!n?[]:Array.isArray(n)?n.flatMap(nodes):typeof n==='object'?[n,...nodes(n.props?.children)]:[]
 return{render,nodes,events,get opens(){return opens},get prompts(){return prompts},native(){events.beforeinstallprompt({preventDefault(){},async prompt(){prompts++}})}}
}
;(async()=>{
 for(const ua of ['iPhone Version/18 Safari','iPhone CriOS/130 Safari','iPhone Instagram']){
  const s=setup(ua),tree=s.render(),all=s.nodes(tree)
  assert.equal(all.filter(n=>n.type==='li').length,3)
  const button=all.find(n=>n.type==='button'&&n.props.children==='Instalar MeuCraque');assert.ok(button)
  await button.props.onClick();assert.equal(s.opens,1)
 }
 const android=setup('Android Chrome/130');assert.equal(android.render(),null);android.native()
 await android.nodes(android.render()).find(n=>n.type==='button'&&n.props.children==='Instalar MeuCraque').props.onClick();assert.equal(android.prompts,1)
 assert.equal(setup('iPhone Version/18 Safari',true).render(),null)
 assert.equal(setup('Android Chrome/130',true).render(),null)
 console.log('PASS: iPhone Safari/Chrome/Instagram guide; three steps; Android native prompt; iOS/Android standalone hidden (mocked hooks/browser).')
})().catch(e=>{console.error(e);process.exitCode=1})
