import test from 'node:test';
import assert from 'node:assert/strict';
import { salvarCatalogo, salvarFuncionario } from './administracao.js';
test('serviço salva destaque e descrição e cria/edita vínculo pela chave composta e duração TIME', async () => {
  const fetchAnterior = globalThis.fetch, storageAnterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const calls = [], storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  globalThis.fetch = async (path, options) => { calls.push([path, JSON.parse(options.body)]); return Response.json(path.startsWith('/api/servicos-funcionarios') ? {} : { idServico: 31 }); };
  try {
    await salvarCatalogo([{ id: 'novo-local', titulo: 'Corte', descricao: 'Descrição', categoria: 'Cortes', preco: 'R$ 120,00', duracao: '90 min', profissional: 'Ana Silva', destaque: true, imagem: 'https://example.test/foto.jpg' }], [], [{ id: 9, nome: 'Ana Silva' }]);
    assert.deepEqual(calls[0], ['/api/servicos', { tipoServico: 'Corte', valor: 120, descricao: 'Descrição', destaque: true }]);
    assert.deepEqual(calls[1], ['/api/servicos-funcionarios', { funcionario: 9, servico: 31, tempoDuracao: '01:30:00' }]);
    assert.equal(JSON.parse(storage.get('fred-servicos-apresentacao'))[31].categoria, 'Cortes');
    calls.length = 0;
    await salvarCatalogo([{ id: 31, titulo: 'Corte', preco: 'R$ 120', duracao: '120 min', profissional: 'Ana Silva' }], [{ id: 31, titulo: 'Corte', preco: 'R$ 120', duracao: '90 min', profissional: 'Ana Silva' }], [{ id: 9, nome: 'Ana Silva' }]);
    assert.deepEqual(calls[1], ['/api/servicos-funcionarios/funcionario/9/servico/31', { funcionario: 9, servico: 31, tempoDuracao: '02:00:00' }]);
  } finally { globalThis.fetch = fetchAnterior; if (storageAnterior === undefined) delete globalThis.localStorage; else Object.defineProperty(globalThis, 'localStorage', storageAnterior); }
});
test('funcionário envia os campos do DTO sem persistir a senha no armazenamento visual', async () => {
  const fetchAnterior = globalThis.fetch, storageAnterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const calls = [], storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  globalThis.fetch = async (path, options) => { calls.push([path, JSON.parse(options.body)]); return Response.json({ idFuncionario: 8 }); };
  try {
    await salvarFuncionario({ nome: 'Ana Silva', telefone: '(11) 98765-4321', email: 'ana@example.test', senha: 'Teste123', status: 'Ativo', dataNascimento: '2000-01-01', especialidades: ['Corte'], cargo: 'Cabeleireira', avatar: '/avatar.svg' }, undefined, [{ id: 31, titulo: 'Corte', duracao: '90 min' }]);
    assert.equal(calls[0][1].dataNascimento, '2000-01-01'); assert.equal(calls[0][1].sobrenome, 'Silva'); assert.equal(calls[0][1].telefone, '11987654321');
    assert.equal(calls[1][1].funcionario, 8);
    assert.doesNotMatch(storage.get('fred-equipe-apresentacao'), /senha|Teste123/);
  } finally { globalThis.fetch = fetchAnterior; if (storageAnterior === undefined) delete globalThis.localStorage; else Object.defineProperty(globalThis, 'localStorage', storageAnterior); }
});


test('troca um dos três destaques liberando a vaga antes de gravar o substituto', async () => {
  const fetchAnterior = globalThis.fetch, storageAnterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const antigos = [1, 2, 3, 4].map(id => ({ id, titulo: `Serviço ${id}`, descricao: 'Descrição', preco: 'R$ 50,00', destaque: id <= 3, profissional: '' }));
  const persistidos = new Map(antigos.map(item => [item.id, item.destaque]));
  const calls = [];
  globalThis.localStorage = { getItem: () => '{}', setItem: () => {} };
  globalThis.fetch = async (path, options) => {
    const id = Number(path.split('/').at(-1));
    const body = JSON.parse(options.body);
    persistidos.set(id, body.destaque);
    assert.ok([...persistidos.values()].filter(Boolean).length <= 3, 'nenhuma requisição pode exceder três destaques');
    calls.push([id, body.destaque]);
    return Response.json({ idServico: id });
  };
  try {
    await salvarCatalogo(antigos.map(item => item.id === 1 ? { ...item, destaque: false } : item.id === 4 ? { ...item, destaque: true } : item), antigos, []);
    assert.deepEqual(calls, [[1, false], [4, true]]);
    assert.deepEqual([...persistidos].filter(([, destaque]) => destaque).map(([id]) => id), [2, 3, 4]);
  } finally { globalThis.fetch = fetchAnterior; if (storageAnterior === undefined) delete globalThis.localStorage; else Object.defineProperty(globalThis, 'localStorage', storageAnterior); }
});
