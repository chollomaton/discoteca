import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const eventBase=process.env.F15_BASE_SHA||'origin/main',head=process.env.F15_HEAD_SHA||'HEAD';
// The event's base.sha may be the PR's opening snapshot, while checkout is
// the freshly generated two-parent PR merge. Validate its actual first parent.
const pr=process.env.GITHUB_EVENT_NAME==='pull_request';
const base=pr?git('rev-parse','HEAD^1'):eventBase;
if(pr){assert.equal(git('rev-parse','HEAD^2'),git('rev-parse',head),'checkout must merge the candidate');git('merge-base','--is-ancestor',eventBase,base);}
const common=git('merge-base',base,head),blob=ref=>git('rev-parse',ref+':datos.json');
assert.equal(blob(head),blob(common),'F15 branch must not modify datos.json');
const merged=git('merge-tree','--write-tree',base,head).split('\n')[0];assert.match(merged,/^[0-9a-f]{40}$/);
assert.equal(blob(merged),blob(base),'merge must preserve newest production data byte for byte');
if(pr)assert.equal(blob('HEAD'),blob(base),'actual PR merge checkout must retain base data');
const bytes=execFileSync('git',['show',base+':datos.json'],{maxBuffer:20*1024*1024});
const count=JSON.parse(bytes).discos.length;
console.log('F15 W8 data protection: branch unchanged, merge base preserved, production records='+count+', SHA256='+createHash('sha256').update(bytes).digest('hex'));
