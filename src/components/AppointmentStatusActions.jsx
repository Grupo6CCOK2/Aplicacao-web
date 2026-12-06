import { useRef, useState } from 'react';
import { useAgora } from '../hooks/useAgora';
import { formatarData, horarioFinal, validarStatusAtendimento } from '../utils/agenda';
import AgendaDialog from './AgendaDialog';
import './AppointmentStatusActions.css';

export default function AppointmentStatusActions({ agendamento, aoAtualizar }) {
  const agora = useAgora();
  const [revisando, setRevisando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const ocupado = useRef(false);
  const novoStatus = agendamento.status === 'Pendente' ? 'Confirmado' : agendamento.status === 'Confirmado' ? 'Concluído' : null;
  const impedimento = novoStatus ? validarStatusAtendimento(agendamento, novoStatus, agora) : '';
  const concluir = novoStatus === 'Concluído';
  const salvar = async () => {
    if (ocupado.current) return;
    const problema = validarStatusAtendimento(agendamento, novoStatus);
    if (problema) { setErro(problema); return; }
    ocupado.current = true; setSalvando(true); setErro(''); setAviso('');
    try {
      const resultado = await aoAtualizar(atuais => atuais.map(item => item.id === agendamento.id ? { ...item, status: novoStatus } : item));
      if (resultado?.ok === false) { setErro(resultado.erro || 'Não foi possível atualizar o atendimento.'); return; }
      setRevisando(false);
      setAviso(concluir ? 'Atendimento concluído. Cortes realizados entram na contagem de fidelidade do cliente.' : 'Agendamento confirmado.');
    } catch { setErro('Não foi possível atualizar o atendimento. Tente novamente.'); }
    finally { ocupado.current = false; setSalvando(false); }
  };
  return <div className="appointment-status-actions">
    {novoStatus && <><button type="button" className="btn-burgundy" disabled={Boolean(impedimento) || salvando} onClick={() => { setErro(''); setAviso(''); setRevisando(true); }}>{concluir ? 'Concluir atendimento' : 'Confirmar agendamento'}</button>
      {impedimento && <p className="appointment-status-hint">{impedimento} {formatarData(agendamento.data)} às {horarioFinal(agendamento.horario || agendamento.hora, agendamento.duracao)}.</p>}</>}
    {aviso && <p className="agenda-notice" role="status">{aviso}</p>}
    {!revisando && erro && <p className="agenda-error" role="alert">{erro}</p>}
    {revisando && <AgendaDialog titulo={concluir ? 'Concluir este atendimento?' : 'Confirmar este agendamento?'} compacto aoFechar={() => { if (!ocupado.current) setRevisando(false); }}>
      <div className="agenda-review"><strong>{agendamento.servico}</strong><p>{agendamento.pessoaAtendida || agendamento.cliente}</p><p>{formatarData(agendamento.data)} · {agendamento.horario || agendamento.hora} às {horarioFinal(agendamento.horario || agendamento.hora, agendamento.duracao)}</p></div>
      <p>{concluir ? 'Confirme que o serviço foi realizado. Cortes concluídos contam para o brinde de fidelidade.' : 'A reserva passará de pendente para confirmada.'}</p>
      {erro && <p className="agenda-error" role="alert">{erro}</p>}
      <div className="agenda-dialog-actions"><button type="button" disabled={salvando} autoFocus onClick={() => setRevisando(false)}>Voltar</button><button type="button" className="btn-burgundy" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando...' : concluir ? 'Sim, concluir' : 'Sim, confirmar'}</button></div>
    </AgendaDialog>}
  </div>;
}
