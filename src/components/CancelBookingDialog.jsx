import { useRef, useState } from 'react';
import AgendaDialog from './AgendaDialog';
import { exigeMotivo, horarioFinal, inicioAgendamento, podeCancelar, validarCancelamento } from '../utils/agenda';
import { useAgora } from '../hooks/useAgora';
export default function CancelBookingDialog({ agendamento, aoFechar, aoConfirmar }) {
  const [etapa, setEtapa] = useState(1);
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const agora = useAgora(1000);
  const obrigatorio = exigeMotivo(agendamento, agora);
  const permitido = podeCancelar(agendamento, agora);
  const minutos = Math.max(0, Math.ceil((inicioAgendamento(agendamento) - agora) / 60000));
  const tempo = `${Math.floor(minutos / 60)}h ${String(minutos % 60).padStart(2, '0')}min`;
  const avancar = async e => {
    e.preventDefault(); if (enviando.current) return;
    const problema = validarCancelamento(agendamento, motivo, new Date());
    if (problema) { if (exigeMotivo(agendamento) && !motivo.trim()) setEtapa(1); setErro(problema); return; }
    if (etapa === 1) { setErro(''); setEtapa(2); return; }
    enviando.current = true; setOcupado(true);
    try { const resultado = await aoConfirmar(agendamento.id, motivo.trim()); if (!resultado.ok) { setErro(resultado.erro); return; } aoFechar(); }
    catch { setErro('Não foi possível cancelar. Tente novamente.'); }
    finally { enviando.current = false; setOcupado(false); }
  };
  return <AgendaDialog titulo={etapa === 2 ? 'Deseja mesmo cancelar?' : 'Cancelar este agendamento?'} compacto={etapa === 2} aoFechar={ocupado ? () => {} : aoFechar}>
    <form noValidate onSubmit={avancar}>
      {etapa === 1 && <><div className="agenda-review"><strong>{agendamento.servico}</strong><p>{agendamento.profissional}</p><p>{agendamento.data} · {agendamento.horario} às {horarioFinal(agendamento.horario, agendamento.duracao)}</p><p>{permitido ? `Faltam ${tempo} para o atendimento.` : 'Este atendimento não pode mais ser cancelado.'}</p></div><p>{obrigatorio ? 'Faltam 2 horas ou menos. Informe o motivo para cancelar.' : 'O motivo é opcional com mais de 2 horas de antecedência.'}</p><label htmlFor="cancel-booking-reason">Motivo {obrigatorio ? '(obrigatório)' : '(opcional)'}</label><textarea id="cancel-booking-reason" maxLength={500} required={obrigatorio} value={motivo} onChange={e => { setMotivo(e.target.value); setErro(''); }} /></>}
      {etapa === 2 && obrigatorio && !motivo.trim() && <p role="status">Faltam duas horas ou menos. Volte para informar o motivo.</p>}
      {erro && <p role="alert" className="agenda-error">{erro}</p>}
      <div className="agenda-dialog-actions"><button autoFocus type="button" disabled={ocupado} onClick={etapa === 1 ? aoFechar : () => setEtapa(1)}>{etapa === 1 ? 'Manter agendamento' : 'Voltar'}</button><button className="btn-burgundy" type="submit" disabled={ocupado || !permitido || (obrigatorio && !motivo.trim())}>{ocupado ? 'Cancelando...' : etapa === 1 ? 'Continuar cancelamento' : 'Sim, cancelar'}</button></div>
    </form>
  </AgendaDialog>;
}
