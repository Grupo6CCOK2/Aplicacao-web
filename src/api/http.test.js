import test from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from './http.js';
test('requisições usam cookie, JSON e tratam corpo vazio sem armazenar token', async () => {
  const calls = [];
  const api = createApi({ fetchImpl: async (...args) => { calls.push(args); return new Response(null, { status: 204 }); } });
  assert.equal(await api('/clientes/logout', { method: 'POST' }), null);
  await api('/clientes', { method: 'POST', body: { nome: 'Ana' } });
  assert.equal(calls[0][0], '/api/clientes/logout'); assert.equal(calls[0][1].credentials, 'include');
  assert.equal(calls[1][1].body, '{"nome":"Ana"}'); assert.equal(calls[1][1].headers.Authorization, undefined);
});
test('401 expira sessão nas rotas protegidas e não expira ao errar a senha de login', async () => {
  let expiracoes = 0;
  const api = createApi({ fetchImpl: async () => new Response('{}', { status: 401 }), onUnauthorized: () => expiracoes++ });
  await assert.rejects(api('/clientes/login'), /senha inválidos/); assert.equal(expiracoes, 0);
  await assert.rejects(api('/clientes/1'), /sessão expirada/); assert.equal(expiracoes, 1);
});
test('conexão indisponível apresenta erro e nunca devolve sucesso demonstrativo', async () => {
  const api = createApi({ fetchImpl: async () => { throw new TypeError('failed to fetch'); } });
  await assert.rejects(api('/agendamentos'), /Java e o banco/);
});
