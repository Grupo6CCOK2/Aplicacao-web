import test from 'node:test';
import assert from 'node:assert/strict';
import { deslocarMes, resumoMensal } from './dashboard.js';

const equipe = [{ id: 1, nome: 'Fred', status: 'Ativo' }, { id: 2, nome: 'Carla', status: 'Ativo' }];
const reserva = (id, data, extras = {}) => ({ id, data, horario: '09:00', duracao: '60 min', profissionalId: 1, profissional: 'Fred', status: 'Confirmado', ...extras });

test('painel mensal separa meses e anos, aceita datas brasileiras e mantém os doze totais do ano', () => {
  const agenda = [reserva(1, '2026-12-08'), reserva(2, '09/12/2026', { status: 'Concluído' }), reserva(3, '2026-12-10', { status: 'Cancelado' }), reserva(4, '2026-11-25'), reserva(5, '2025-12-10')];
  const dezembro = resumoMensal(agenda, equipe, '2026-12');
  assert.deepEqual(dezembro.agendamentos.map(item => item.id), [1, 2, 3]);
  assert.equal(dezembro.total, 3);
  assert.equal(dezembro.concluidos, 1);
  assert.equal(dezembro.cancelados, 1);
  assert.equal(dezembro.porMes[10].quantidade, 1);
  assert.equal(dezembro.porMes[11].quantidade, 3);
  assert.equal(resumoMensal(agenda, equipe, '2025-12').total, 1);
});
test('ocupação usa a duração real e a capacidade de todos os profissionais; cancelamento libera a ocupação', () => {
  const agenda = [reserva(1, '2026-12-08', { duracao: '120 min' }), reserva(2, '2026-12-08', { profissionalId: 2, profissional: 'Carla', horario: '13:00', duracao: '30 min', status: 'Concluido' }), reserva(3, '2026-12-09', { status: 'Cancelado', duracao: '180 min' })];
  const resumo = resumoMensal(agenda, equipe, '2026-12');
  assert.equal(resumo.diasFuncionamento, 23);
  assert.equal(resumo.capacidadeMinutos, 23 * 600 * 2);
  assert.equal(resumo.minutosOcupados, 150);
  assert.equal(resumo.ocupacao, 150 / (23 * 600 * 2) * 100);
  assert.equal(resumo.porProfissional[0].minutosOcupados, 120);
  assert.equal(resumo.porProfissional[1].minutosOcupados, 30);
});
test('ocupação não duplica conflitos, exclui almoço e dias fechados e respeita os IDs mesmo com nomes iguais', () => {
  const nomesIguais = equipe.map(item => ({ ...item, nome: 'Fred' }));
  const agenda = [reserva(1, '2026-12-08', { horario: '11:00', duracao: '180 min' }), reserva(2, '2026-12-08', { horario: '13:00', duracao: '120 min' }), reserva(3, '2026-12-06', { duracao: '180 min' }), reserva(4, '2026-12-08', { profissionalId: 2, horario: '19:30', duracao: '60 min' })];
  const resumo = resumoMensal(agenda, nomesIguais, '2026-12');
  assert.equal(resumo.porProfissional[0].minutosOcupados, 180);
  assert.equal(resumo.porProfissional[1].minutosOcupados, 30);
  assert.equal(resumo.minutosOcupados, 210);
});
test('meses sem reservas e sem equipe não geram NaN, e profissional inativo só contribui quando atendeu no mês', () => {
  const vazia = resumoMensal([], [], '2028-02');
  assert.equal(vazia.total, 0);
  assert.equal(vazia.ocupacao, 0);
  assert.equal(vazia.diasFuncionamento, 21);
  const inativa = [{ id: 1, nome: 'Fred', status: 'Inativo' }];
  assert.equal(resumoMensal([], inativa, '2026-12').porProfissional.length, 0);
  assert.equal(resumoMensal([reserva(1, '2026-12-08')], inativa, '2026-12').porProfissional.length, 1);
});
test('navegação mensal atravessa a virada do ano e recusa períodos inválidos', () => {
  assert.equal(deslocarMes('2026-12', 1), '2027-01');
  assert.equal(deslocarMes('2027-01', -1), '2026-12');
  assert.throws(() => resumoMensal([], [], '2026-13'));
});
