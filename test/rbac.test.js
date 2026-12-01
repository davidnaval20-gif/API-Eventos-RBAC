const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// O Neon fica fora destes testes. O arquivo temporario sera excluido no final.
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'api-rbac-teste-'));
process.env.DATABASE_URL = '';
process.env.RBAC_DATA_FILE = path.join(sandbox, 'teste.json');
process.env.JWT_SECRET = 'chave-exclusiva-testes-local-sem-dados-reais-2026';
const bcrypt = require('bcryptjs');
const db = require('../src/store');
const app = require('../src/app');

test('RBAC e funcionalidades principais (JSON isolado, SEM Neon)', async (t) => {
  await db.init();
  const secret = process.env.JWT_SECRET;
  const users = {};
  const addUser = async (key, role) => {
    users[key] = await db.add('users', {
      name: 'Pessoa ' + key,
      email: key.toLowerCase() + '@exemplo.test',
      password: await bcrypt.hash('SenhaLocal123!', 8),
      role
    });
  };
  await addUser('admin','ADMIN');
  await addUser('editor','EDITOR');
  await addUser('user','USER');
  await addUser('outro','USER');
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (method, endpoint, body, token) => {
    const resp = await fetch(base+endpoint, {
      method,
      headers: {
        ...(body === undefined ? {} : {'Content-Type':'application/json'}),
        ...(token ? {Authorization:'Bearer '+token} : {})
      },
      ...(body === undefined ? {} : {body: JSON.stringify(body)})
    });
    const raw = await resp.text();
    return {status: resp.status, data: raw ? JSON.parse(raw):null};
  };
  const login = async (key) => {
    const x=await request('POST','/auth/login',{email:users[key].email,password:'SenhaLocal123!'});
    assert.equal(x.status,200);
    assert.equal(x.data.user.role,users[key].role);
    return x.data.token;
  };
  try {
    const admin=await login('admin');
    const editor=await login('editor');
    const user=await login('user');
    await t.test('401 sem token em rota protegida',async()=>{
      assert.equal((await request('GET','/users')).status,401);
    });
    await t.test('USER nao cria eventos 403',async()=>{
      assert.equal((await request('POST','/events',{title:'Bloqueado',date:'2026-12-03'},user)).status,403);
    });
    let ev;
    await t.test('EDITOR cria evento 201; GET publico 200',async()=>{
      const r=await request('POST','/events',{title:'Teste automatizado',date:'2026-12-03'},editor);
      assert.equal(r.status,201);ev=r.data;
      assert.equal((await request('GET','/events')).status,200);
    });
    await t.test('EDITOR nao exclui evento 403',async()=>{
      assert.equal((await request('DELETE','/events/'+ev.id,undefined,editor)).status,403);
    });
    await t.test('EDITOR pode editar dados de outro USER 200 (regra do PDF)',async()=>{
      const r=await request('PATCH','/users/'+users.outro.id,{name:'Nome Ajustado'},editor);
      assert.equal(r.status,200);assert.equal(r.data.name,'Nome Ajustado');
    });
    await t.test('EDITOR nao muda perfil nem edita ADMIN 403',async()=>{
      assert.equal((await request('PUT','/users/'+users.outro.id,{role:'ADMIN'},editor)).status,403);
      assert.equal((await request('PATCH','/users/'+users.admin.id,{name:'Intrusao'},editor)).status,403);
    });
    await t.test('USER so edita proprio perfil e nao lista todos 403',async()=>{
      assert.equal((await request('PATCH','/users/'+users.user.id,{name:'Meu Nome'},user)).status,200);
      assert.equal((await request('PATCH','/users/'+users.outro.id,{name:'Intrusao'},user)).status,403);
      assert.equal((await request('GET','/users',undefined,user)).status,403);
    });
    let sub;
    await t.test('USER se inscreve 201; consulta suas inscricoes 200',async()=>{
      const r=await request('POST','/subscriptions',{event_id:ev.id},user);assert.equal(r.status,201);sub=r.data;
      const list=await request('GET','/subscriptions',undefined,user);assert.equal(list.status,200);
      assert.equal(list.data.length,1);
    });
    await t.test('Comprovante JSON 200 por ID da inscricao',async()=>{
      const r=await request('GET','/certificates/'+sub.id,undefined,user);
      assert.equal(r.status,200);assert.equal(r.data.certificate_id,'CERT-'+sub.id);
    });
    await t.test('ADMIN pode excluir evento 200',async()=>{
      assert.equal((await request('DELETE','/events/'+ev.id,undefined,admin)).status,200);
    });
  } finally {
    await new Promise((resolve,reject)=>server.close(err=>err?reject(err):resolve()));
    await db.close();
    fs.rmSync(sandbox,{recursive:true,force:true});
  }
});
