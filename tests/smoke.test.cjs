const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {spawnSync} = require('node:child_process');
const root = path.join(__dirname, '..');
function script(file) {
  const html = fs.readFileSync(path.join(root,file),'utf8');
  const match = html.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/);
  assert.ok(match, 'script exists in '+file);
  return match[1];
}
function helper(source,name,context={}) {
  const start=source.indexOf('function '+name+'(');
  assert.notEqual(start,-1);
  const end=source.indexOf('\n}',start);
  assert.notEqual(end,-1);
  return vm.runInNewContext('('+source.slice(start,end+2)+')',context);
}
for (const file of ['index.html','metals.html','chat.html']) {
  test(file+' parses',()=>{
    const result=spawnSync(process.execPath,['--check','--input-type='+ (file==='chat.html'?'module':'commonjs')],{input:script(file),encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);
  });
}
test('stock search matches symbol, company or sector case-insensitively',()=>{
  const match=helper(script('index.html'),'matchesStockSearch');
  const r={sym:'TCS',name:'Tata Consultancy Services',sector:'IT'};
  assert.equal(match(r,'tcs'),true);
  assert.equal(match(r,'  consultancy  '),true);
  assert.equal(match(r,'IT'),true);
  assert.equal(match(r,'copper'),false);
  assert.equal(match(r,''),true);
});
test('CSV quotes cells and neutralizes spreadsheet formulas',()=>{
  const cell=helper(script('index.html'),'csvCell');
  assert.equal(cell('a,b'),'"a,b"');
  assert.equal(cell('a"b'),'"a""b"');
  assert.equal(cell('=1+1'),'"\'=1+1"');
  assert.equal(cell(-4.5),'"-4.5"');
  assert.equal(cell(null),'""');
});
test('metals estimate handles purity, grams, kilos, ounces and invalid input',()=>{
  const estimate=helper(script('metals.html'),'benchmarkEstimate',{OZ:31.1034768,LB:453.59237});
  assert.equal(estimate(100,10,'g','g',24),1000);
  assert.equal(estimate(100,12,'g','g',22),1100);
  assert.equal(estimate(10,100,'g','kg',24),1);
  assert.equal(estimate(10,2,'kg','kg',24),20);
  assert.ok(Math.abs(estimate(1,1,'oz','g',24)-31.1034768)<1e-9);
  assert.equal(estimate(10,-1,'g','g',24),null);
  assert.equal(estimate(10,1,'bad','g',24),null);
  assert.equal(estimate(10,1,'g','g',25),null);
});
test('chat escapes untrusted message text',()=>{
  const escape=helper(script('chat.html'),'escapeHtml');
  assert.equal(escape('<img src=x onerror="x">'),'&lt;img src=x onerror=&quot;x&quot;&gt;');
  assert.equal(escape('&'), '&amp;');
});
