const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function environment(initial={}){
 const values=new Map(Object.entries(initial)),els=new Map();
 const element=id=>{if(!els.has(id))els.set(id,{id,innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector(){return this},closest(){return this},addEventListener(){}});return els.get(id)};
 const document={getElementById:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const ctx={document,localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)},sessionStorage:{getItem:()=>null,removeItem(){}},window:{},navigator:{onLine:false},location:{href:'https://example.test/',protocol:'https:'},URL,URLSearchParams,structuredClone,console,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},Intl,Date,Math,FormData:class{},crypto:require('node:crypto').webcrypto};
 vm.createContext(ctx);return {ctx,values,els,run:s=>vm.runInContext(s,ctx)};
}
const order=['catalog','data','spotify','app','songs','collection-ui','gigs','setlists','storage','start'];
const next=environment();for(const name of order)next.run(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'));
for(const page of ['home','songs','events','setlists']){
 next.run("setPage('"+page+"')");
 assert.ok(next.els.get('main').innerHTML.length, page+' should render');
}
const existing={'songs':[{id:'keep',title:'Keep',artist:'Band'}],events:[{id:'g',text:'Gig',practiceSongIds:['keep']}],setlists:[{id:'l',name:'List',songIds:['keep']}]};
const saved=environment({'bandrom-data':JSON.stringify(existing)});for(const name of order)saved.run(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'));
assert.equal(saved.run('data.songs[0].id'),'keep');assert.equal(saved.run('data.events[0].practiceSongIds[0]'),'keep');assert.equal(saved.run('data.setlists[0].songIds[0]'),'keep');
console.log('Passed: four pages and existing data preservation.');


