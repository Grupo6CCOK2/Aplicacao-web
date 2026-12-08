import { agendaProfissional, duracaoEmMinutos, inicioAgendamento, minutosDoHorario, paraISO, statusAtivo } from './agenda.js';

const normalizar = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export const mesValido = mes => /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) && Number(mes.slice(0, 4)) >= 1900;
export function deslocarMes(mes, passo) {
  const [ano, numero] = mes.split('-').map(Number);
  const data = new Date(ano, numero - 1 + passo, 1, 12);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}
export function nomeDoMes(mes) {
  const [ano, numero] = mes.split('-').map(Number);
  return new Date(ano, numero - 1, 1, 12).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}
const ocupaAgenda = item => statusAtivo(item) || normalizar(item.status) === 'concluido';
function pertenceAoProfissional(item, profissional) {
  return item.profissionalId != null && profissional.id != null
    ? String(item.profissionalId) === String(profissional.id)
    : agendaProfissional([item], profissional.nome).length > 0;
}
function minutosReservados(agenda) {
  // Unir intervalos do mesmo dia evita contar duas vezes reservas sobrepostas.
  const dias = new Map();
  for (const item of agenda.filter(ocupaAgenda)) {
    const data = paraISO(item.data);
    const dia = new Date(`${data}T12:00:00`).getDay();
    if (!Number.isFinite(dia) || [0, 1].includes(dia)) continue;
    const inicio = minutosDoHorario(item.horario || item.hora);
    const fim = inicio + duracaoEmMinutos(item.duracao);
    for (const [abre, fecha] of [[540, 720], [780, 1200]]) {
      const intervalo = [Math.max(abre, inicio), Math.min(fecha, fim)];
      if (intervalo[1] <= intervalo[0] || !intervalo.every(Number.isFinite)) continue;
      if (!dias.has(data)) dias.set(data, []);
      dias.get(data).push(intervalo);
    }
  }
  let minutos = 0;
  for (const intervalos of dias.values()) {
    let fimAnterior = -Infinity;
    for (const [inicio, fim] of intervalos.sort((a, b) => a[0] - b[0])) {
      minutos += Math.max(0, fim - Math.max(inicio, fimAnterior));
      fimAnterior = Math.max(fimAnterior, fim);
    }
  }
  return minutos;
}
export function resumoMensal(agenda, funcionarios, mes) {
  if (!mesValido(mes)) throw new Error('Selecione um mês e ano válidos.');
  const [ano, numero] = mes.split('-').map(Number);
  const agendamentos = agenda.filter(item => paraISO(item.data).slice(0, 7) === mes)
    .sort((a, b) => inicioAgendamento(a) - inicioAgendamento(b));
  const diasDoMes = new Date(ano, numero, 0).getDate();
  let diasFuncionamento = 0;
  for (let dia = 1; dia <= diasDoMes; dia++) {
    if (![0, 1].includes(new Date(ano, numero - 1, dia, 12).getDay())) diasFuncionamento++;
  }
  const porProfissional = funcionarios.filter(profissional => profissional.status === 'Ativo'
    || agendamentos.some(item => ocupaAgenda(item) && pertenceAoProfissional(item, profissional)))
    .map(profissional => {
      const reservas = agendamentos.filter(item => pertenceAoProfissional(item, profissional));
      const minutosOcupados = minutosReservados(reservas);
      const capacidadeMinutos = diasFuncionamento * 600;
      return { ...profissional, agendamentos: reservas.length, minutosOcupados, capacidadeMinutos,
        ocupacao: capacidadeMinutos ? minutosOcupados / capacidadeMinutos * 100 : 0 };
    });
  const capacidadeMinutos = porProfissional.reduce((total, item) => total + item.capacidadeMinutos, 0);
  const minutosOcupados = porProfissional.reduce((total, item) => total + item.minutosOcupados, 0);
  const porMes = meses.map((nome, indice) => {
    const periodo = `${ano}-${String(indice + 1).padStart(2, '0')}`;
    return { mes: nome, periodo, quantidade: agenda.filter(item => paraISO(item.data).slice(0, 7) === periodo).length };
  });
  return { agendamentos, total: agendamentos.length,
    concluidos: agendamentos.filter(item => normalizar(item.status) === 'concluido').length,
    cancelados: agendamentos.filter(item => normalizar(item.status) === 'cancelado').length,
    diasFuncionamento, porProfissional, porMes, capacidadeMinutos, minutosOcupados,
    ocupacao: capacidadeMinutos ? minutosOcupados / capacidadeMinutos * 100 : 0 };
}
export const formatarHoras = minutos => (minutos / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const formatarTaxa = taxa => taxa.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
