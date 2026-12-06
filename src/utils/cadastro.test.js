import test from 'node:test';
import assert from 'node:assert/strict';
import { validarCadastro, validarDependente, limparNome, limparTelefone } from './cadastro.js';
import { separarAgendamentos } from './agenda.js';
const valido = { nome: 'João', sobrenome: 'D’Ávila', nascimento: '2000-02-29', telefone: '11987654321', email: 'joao@exemplo.com', senha: 'Abc123', confirmarSenha: 'Abc123' };
const agora = new Date('2026-12-01T13:46:00');

test('dependente exige nascimento válido, permite recém-nascido e rejeita data futura', () => {
  const dados = { nome: 'Lucas Silva', parentesco: 'Filho(a)', dataNascimento: '2015-04-10' };
  assert.equal(validarDependente(dados, agora), '');
  assert.equal(validarDependente({ ...dados, dataNascimento: '2026-12-01' }, agora), '');
  for (const dataNascimento of ['', '2026-12-02', '2025-02-29']) assert.ok(validarDependente({ ...dados, dataNascimento }, agora));
  assert.ok(validarDependente({ ...dados, nome: 'Lucas123' }, agora));
});
test('cadastro aceita acentos e exige nomes, telefone, data, e-mail e senha válidos', () => {
  assert.equal(validarCadastro(valido, agora), '');
  for (const campo of ['nome', 'sobrenome']) for (const valor of ['A', 'A1', '  ', '12']) assert.ok(validarCadastro({ ...valido, [campo]: valor }, agora));
  for (const telefone of ['1199999999a', '1199', '119876543210']) assert.ok(validarCadastro({ ...valido, telefone }, agora));
  for (const email of ['a@b', '@.', 'a@b.', 'a b@exemplo.com']) assert.ok(validarCadastro({ ...valido, email }, agora));
  for (const nascimento of ['2026-12-02', '2026-12-01', '2025-02-29', '']) assert.ok(validarCadastro({ ...valido, nascimento }, agora));
  for (const senha of ['123456', 'abcdef', 'a12']) assert.ok(validarCadastro({ ...valido, senha, confirmarSenha: senha }, agora));
  assert.equal(limparNome('João123'), 'João'); assert.equal(limparTelefone('(11) 9abc8765-4321'), '11987654321');
});
test('agendamentos abertos excluem passado e cancelados; histórico preserva ambos', () => {
  const rows = [
    { id: 1, data: '01/12/2026', horario: '15:45', duracao: '45 min', status: 'Confirmado' },
    { id: 2, data: '25/11/2026', horario: '15:45', status: 'Confirmado' },
    { id: 3, data: '02/12/2026', horario: '15:45', status: 'Cancelado' },
    { id: 4, data: '01/12/2026', horario: '13:30', duracao: '45 min', status: 'Confirmado' },
  ];
  const resultado = separarAgendamentos(rows, agora);
  assert.deepEqual(resultado.abertos.map(item => item.id), [4, 1]);
  assert.deepEqual(resultado.historico.map(item => item.id), [3, 2]);
});
