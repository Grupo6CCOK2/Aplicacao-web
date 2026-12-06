import { useRef, useState } from "react";
import AgendaDialog from "./AgendaDialog";
import { useAgora } from "../hooks/useAgora";
import { dataLocal, gerarHorarios, horarioDisponivel, horarioFinal } from "../utils/agenda";

import { servicosIniciais } from "../data/servicos";
import { funcionariosIniciais } from "../data/funcionarios";
import { profissionaisDoServico } from "../utils/profissionais";

const horariosGrade = gerarHorarios();

export default function BookingPage(props) {
  if (props.servicos && !props.servicos.some(item => item.ativo !== false)) return <p className="app-message">Nenhum serviço disponível para agendamento no momento.</p>;
  return <BookingContent {...props} />;
}
function BookingContent({
  servicoInicial,
  servicos = servicosIniciais,
  funcionarios = funcionariosIniciais,
  meusAgendamentos,
  aoAdicionarAgendamento,
  agendaCompleta = meusAgendamentos,
  bloqueios = [],
  aoVerMeusAgendamentos,
  dependentes = [],
  nomeTitular = 'Eu mesmo(a)',
  aoGerenciarDependentes,
}) {
  const servicosDisponiveis = servicos.filter(item => item.ativo !== false);
  const agora = useAgora();
  const confirmando = useRef(false);
  const [reservaEmRevisao, setReservaEmRevisao] = useState(null);
  const [reservaConfirmada, setReservaConfirmada] = useState(null);
  const estaDisponivel = (data, hora, servico) => Boolean(servico.profissional) && horarioDisponivel(data, hora, servico, agendaCompleta, agora, bloqueios);
  const [profissionalSelecionado, setProfissionalSelecionado] = useState('');
  const [servicoSelecionado, setServicoSelecionado] = useState(
    () => servicosDisponiveis.some(item => item.titulo === servicoInicial) ? servicoInicial : servicosDisponiveis[0].titulo,
  );
  const [indiceMes, setIndiceMes] = useState(0);
  const [diaSelecionado, setDiaSelecionado] = useState(null);
  const [horarioSelecionado, setHorarioSelecionado] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);

  const [erro, setErro] = useState("");
  const [dependenteSelecionado, setDependenteSelecionado] = useState('');
  const dependenteAtual = dependentes.find(item => String(item.id) === dependenteSelecionado);
  const pessoaAtendida = dependenteAtual?.nome || nomeTitular;
  const [mesBase] = useState(() => new Date());
  const servicoCatalogo =
    servicosDisponiveis.find((s) => s.titulo === servicoSelecionado) ||
    servicosDisponiveis[0];
  const profissionais = profissionaisDoServico(servicoCatalogo, funcionarios);
  const profissionalAtual = profissionais.find(item => item.nome === profissionalSelecionado)
    || profissionais.find(item => item.nome === servicoCatalogo.profissional || (item.nome === 'Fred Santos' && servicoCatalogo.profissional === 'Fred'))
    || profissionais[0];
  const dadosServico = { ...servicoCatalogo, profissional: profissionalAtual?.nome || '', duracao: servicoCatalogo.duracoesPorProfissional?.[profissionalAtual?.id] ? `${servicoCatalogo.duracoesPorProfissional[profissionalAtual.id]} min` : servicoCatalogo.duracao, cargo: profissionalAtual?.cargo || '', iniciais: profissionalAtual?.nome.split(' ').map(parte => parte[0]).slice(0, 2).join('') || '' };

  const mesesConfig = Array.from({ length: 12 }, (_, offset) => {
    const inicio = new Date(
      mesBase.getFullYear(),
      mesBase.getMonth() + offset,
      1,
    );
    const totalDias = new Date(
      inicio.getFullYear(),
      inicio.getMonth() + 1,
      0,
    ).getDate();
    return {
      nome: inicio.toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      }),
      ano: inicio.getFullYear(),
      mesNumero: String(inicio.getMonth() + 1).padStart(2, "0"),
      espacosVaziosInicio: (inicio.getDay() + 6) % 7,
      totalDias,
      diasDisponiveis: Array.from(
        { length: totalDias },
        (_, i) => i + 1,
      ).filter((dia) => {
        const data = dataLocal(
          new Date(inicio.getFullYear(), inicio.getMonth(), dia),
        );
        return horariosGrade.some((hora) =>
          estaDisponivel(data, hora, dadosServico),
        );
      }),
    };
  });

  const mesAtual = mesesConfig[indiceMes];

  const dataFormatada = diaSelecionado
    ? `${String(diaSelecionado).padStart(2, "0")}/${mesAtual.mesNumero}/${mesAtual.ano}`
    : null;

  const etapaAtual = !profissionalAtual ? 1 : !diaSelecionado || !horarioSelecionado ? 2 : 3;
  const dataISO = diaSelecionado
    ? `${mesAtual.ano}-${mesAtual.mesNumero}-${String(diaSelecionado).padStart(2, "0")}`
    : "";
  const horariosDisponiveis = dataISO
    ? horariosGrade.filter((hora) => estaDisponivel(dataISO, hora, dadosServico))
    : [];
  const prontoParaConfirmar = Boolean(
    dataISO &&
    horarioSelecionado &&
    estaDisponivel(
      dataISO,
      horarioSelecionado,
      dadosServico),
  );

  const revisarAgendamento = () => {
    if (dependenteSelecionado && !dependenteAtual) { setErro('Selecione novamente quem será atendido.'); return; }
    if (!prontoParaConfirmar) { setErro('Este horário não está disponível. Escolha outro.'); return; }
    setErro('');
    confirmando.current = false;
    setReservaEmRevisao({ id: crypto.randomUUID(), dependenteId: dependenteAtual?.id ?? null, pessoaAtendida, duracao: dadosServico.duracao, servico: dadosServico.titulo, servicoId: dadosServico.id, profissionalId: profissionalAtual?.id, profissional: dadosServico.profissional, data: dataFormatada, horario: horarioSelecionado, valor: dadosServico.preco, status: 'Pendente' });
  };
  const confirmarAgendamento = async () => {
    if (confirmando.current || !reservaEmRevisao) return;
    confirmando.current = true;
    let resultado;
    try { resultado = await aoAdicionarAgendamento(reservaEmRevisao); } catch { resultado = { ok: false, erro: "Não foi possível confirmar. Tente novamente." }; }
    if (!resultado.ok) { confirmando.current = false; setErro(resultado.erro); return; }
    setReservaConfirmada(reservaEmRevisao);
    setReservaEmRevisao(null);
    setDiaSelecionado(null);
    setHorarioSelecionado(null);
    setErro('');
  };

  return (
    <div style={styles.pageWrapper}>
      {/* Faixa Superior */}
      <section style={styles.topHeader}>
        <div className="container" style={styles.topHeaderRow}>
          <div>
            <span style={styles.kicker}>UM TEMPO PARA VOCÊ</span>
            <h1 style={styles.pageTitle}>Agendar atendimento</h1>
            <p style={styles.pageSubtitle}>
              Escolha o serviço, seu especialista e o melhor horário sem filas.
            </p>
          </div>

          <button
            onClick={() => setModalAberto(true)}
            style={styles.myBookingsBtn}
          >
            <span>📅 Meus Agendamentos</span>
            <span style={styles.countBadge}>{meusAgendamentos.length}</span>
          </button>
        </div>

        {/* Barra de Progresso das 3 Etapas */}
        <div className="container" style={styles.stepperRow}>
          <div style={{ ...styles.stepItem, ...(etapaAtual > 1 ? styles.stepDone : styles.stepActive) }}>
            <span style={etapaAtual > 1 ? styles.stepCircleDone : styles.stepCircleActive}>{etapaAtual > 1 ? '✓' : '1'}</span>
            <div>
              <strong style={styles.stepTitle}>Profissional e Serviço</strong>
              <span style={styles.stepDesc}>Escolha quem cuida de você</span>
            </div>
          </div>

          <div
            style={{
              ...styles.stepItem,
              ...(etapaAtual >= 2 ? styles.stepActive : {}),
            }}
          >
            <span
              style={
                etapaAtual === 3
                  ? styles.stepCircleDone
                  : styles.stepCircleActive
              }
            >
              {etapaAtual === 3 ? "✓" : "2"}
            </span>
            <div>
              <strong style={styles.stepTitle}>Data e Horário</strong>
              <span style={styles.stepDesc}>Encontre seu melhor horário</span>
            </div>
          </div>

          <div
            style={{
              ...styles.stepItem,
              ...(etapaAtual === 3 ? styles.stepActive : {}),
            }}
          >
            <span
              style={
                etapaAtual === 3
                  ? styles.stepCircleActive
                  : styles.stepCircleIdle
              }
            >
              3
            </span>
            <div>
              <strong style={styles.stepTitle}>Confirmação</strong>
              <span style={styles.stepDesc}>Revise e confirme</span>
            </div>
          </div>
        </div>
      </section>

      {/* Corpo Principal em 3 Colunas */}
      <section style={styles.mainSection}>
        <div className="container booking-grid">
          {/* ==================== ETAPA 1: SERVIÇO E PROFISSIONAL ==================== */}
          <div style={styles.card}>
            <span style={styles.stepTag}>ETAPA 1</span>
            <h2 style={styles.cardHeading}>Serviço e especialista</h2>

            <label htmlFor="booking-person" style={styles.label}>Para quem é o atendimento?</label>
            <select id="booking-person" className="auth-input" value={dependenteSelecionado} onChange={e => { setDependenteSelecionado(e.target.value); setErro(''); }} style={{ marginBottom: '12px' }}>
              <option value="">Para mim — {nomeTitular}</option>
              {dependentes.map(item => <option key={item.id} value={String(item.id)}>{item.nome} — {item.parentesco}</option>)}
            </select>
            {aoGerenciarDependentes && <button type="button" className="booking-manage-dependents" onClick={aoGerenciarDependentes}>Cadastrar ou consultar dependentes</button>}

            <label style={styles.label}>Selecione o serviço</label>
            <select
              value={servicoSelecionado}
              onChange={(e) => {
                setServicoSelecionado(e.target.value);
                setProfissionalSelecionado('');
                setDiaSelecionado(null);
                setErro("");
                setHorarioSelecionado(null);
              }}
              className="auth-input"
              style={{ marginBottom: "20px", fontWeight: 600 }}
            >
              {servicosDisponiveis.map((srv) => (
                <option key={srv.titulo} value={srv.titulo}>
                  {srv.titulo} — {srv.preco}
                </option>
              ))}
            </select>

            <label htmlFor="booking-professional" style={styles.label}>Escolha o profissional</label>
            <select id="booking-professional" className="auth-input" value={profissionalAtual?.nome || ''} disabled={!profissionais.length} onChange={e => { setProfissionalSelecionado(e.target.value); setDiaSelecionado(null); setHorarioSelecionado(null); setErro(''); }} style={{ marginBottom: '16px' }}>
              {!profissionais.length && <option value="">Nenhum profissional disponível</option>}
              {profissionais.map(item => <option key={item.id} value={item.nome}>{item.nome} — {item.cargo}</option>)}
            </select>
            {profissionalAtual && <div style={styles.specialistCard}>
              <div style={styles.avatarCircle}>{dadosServico.iniciais}</div>

              <div style={{ flex: 1 }}>
                <strong style={styles.specialistName}>
                  {dadosServico.profissional}
                </strong>
                <span style={styles.specialistRole}>{dadosServico.cargo}</span>
                {profissionalAtual && <span style={styles.activePill}>Atende este serviço</span>}
              </div>

              <span style={styles.checkMark}>✓</span>
            </div>}

            <p style={styles.helperNote}>
              {profissionalAtual ? 'Escolha entre os profissionais que atendem este serviço. Os horários disponíveis são atualizados conforme a agenda de cada um.' : 'Este serviço ainda não está disponível para agendamento online. Os horários serão liberados após a definição do profissional e da duração.'}
            </p>
          </div>

          {/* ==================== ETAPA 2: DATA E HORÁRIO ==================== */}
          <div style={{ ...styles.card, ...styles.cardHighlighted }}>
            <span style={styles.stepTag}>ETAPA 2</span>
            <h2 style={styles.cardHeading}>Escolha data e horário</h2>

            {/* Cabeçalho do Calendário */}
            <div style={styles.calendarHeader}>
              <button
                type="button"
                disabled={indiceMes === 0}
                onClick={() => {
                  setIndiceMes((mes) => mes - 1);
                  setDiaSelecionado(null);
                  setHorarioSelecionado(null);
                }}
                style={
                  indiceMes === 0
                    ? styles.monthArrowDisabled
                    : styles.monthArrow
                }
              >
                ‹
              </button>

              <strong style={styles.monthTitle}>{mesAtual.nome}</strong>

              <button
                type="button"
                disabled={indiceMes === mesesConfig.length - 1}
                onClick={() => {
                  setIndiceMes((mes) => mes + 1);
                  setDiaSelecionado(null);
                  setHorarioSelecionado(null);
                }}
                style={
                  indiceMes === mesesConfig.length - 1
                    ? styles.monthArrowDisabled
                    : styles.monthArrow
                }
              >
                ›
              </button>
            </div>

            {/* Dias da semana */}
            <div className="calendar-days-grid" style={{ marginBottom: "8px" }}>
              {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
                <span key={d} style={styles.weekDayLabel}>
                  {d}
                </span>
              ))}
            </div>

            {/* Grade de dias do mês */}
            <div className="calendar-days-grid">
              {Array.from({ length: mesAtual.espacosVaziosInicio }).map(
                (_, idx) => (
                  <div key={`empty-${idx}`} />
                ),
              )}

              {Array.from({ length: mesAtual.totalDias }).map((_, idx) => {
                const dia = idx + 1;
                const disponivel = mesAtual.diasDisponiveis.includes(dia);
                const selecionado = diaSelecionado === dia;

                let estiloDia = styles.dayDisabled;
                if (selecionado) estiloDia = styles.daySelected;
                else if (disponivel) estiloDia = styles.dayAvailable;

                return (
                  <button
                    key={dia}
                    type="button"
                    disabled={!disponivel}
                    onClick={() => {
                      setDiaSelecionado(dia);
                      setHorarioSelecionado(null);
                    }}
                    style={estiloDia}
                  >
                    {dia}
                  </button>
                );
              })}
            </div>

            {/* Horários Disponíveis */}
            <div style={styles.slotsSection}>
              <strong style={styles.slotsHeading}>Horários disponíveis</strong>
              {!diaSelecionado ? (
                <p style={styles.slotsHint}>
                  {profissionalAtual ? 'Selecione uma data destacada acima para ver os horários.' : 'Ainda não há horários liberados para este serviço.'}
                </p>
              ) : horariosDisponiveis.length === 0 ? (
                <p style={styles.slotsHint} role="status">
                  Não há horários disponíveis para este serviço nessa data. Escolha outro dia.
                </p>
              ) : (
                <div className="time-slots-grid" style={{ marginTop: "12px" }}>
                  {horariosDisponiveis.map((hora) => {
                    const ativo = horarioSelecionado === hora;
                    return (
                      <button
                        key={hora}
                        type="button"
                        onClick={() => setHorarioSelecionado(hora)}
                        style={ativo ? styles.slotBtnSelected : styles.slotBtn}
                      >
                        {hora}<small style={{ display: 'block', fontSize: '.65rem', fontWeight: 400 }}>até {horarioFinal(hora, dadosServico.duracao)}</small>
                      </button>
                    );
                  })}
                </div>
              )}

              <span style={styles.advanceNote}>
                Agende com pelo menos 2 horas de antecedência.
              </span>
            </div>
          </div>

          {/* ==================== ETAPA 3: RESUMO ==================== */}
          <div style={styles.card}>
            <span style={styles.stepTag}>ETAPA 3</span>
            <h2 style={styles.cardHeading}>Resumo do agendamento</h2>

            <div style={styles.scissorsBadge}>✂️</div>

            <div style={styles.summaryList}>
              <div style={styles.summaryRow}><span style={styles.summaryLabel}>Pessoa atendida</span><strong style={styles.summaryValue}>{pessoaAtendida}</strong></div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Profissional</span>
                <strong style={styles.summaryValue}>
                  {dadosServico.profissional || 'A definir'}
                </strong>
              </div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Serviço</span>
                <strong style={styles.summaryValue}>
                  {dadosServico.titulo}
                </strong>
              </div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Data</span>
                <strong
                  style={
                    dataFormatada
                      ? styles.summaryValue
                      : styles.summaryPlaceholder
                  }
                >
                  {dataFormatada || "Selecione"}
                </strong>
              </div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Horário</span>
                <strong
                  style={
                    horarioSelecionado
                      ? styles.summaryValue
                      : styles.summaryPlaceholder
                  }
                >
                  {horarioSelecionado ? `${horarioSelecionado} às ${horarioFinal(horarioSelecionado, dadosServico.duracao)}` : "Selecione"}
                </strong>
              </div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Duração</span>
                <strong style={styles.summaryValue}>
                  {dadosServico.duracao || 'A definir'}
                </strong>
              </div>
            </div>

            <div style={styles.totalRow}>
              <span style={styles.totalLabel}>Valor estimado</span>
              <strong style={styles.totalPrice}>{dadosServico.preco}</strong>
            </div>

            <button
              type="button"
              disabled={!prontoParaConfirmar}
              onClick={revisarAgendamento}
              style={
                prontoParaConfirmar
                  ? styles.confirmBtnActive
                  : styles.confirmBtnDisabled
              }
            >
              Revisar agendamento →
            </button>

            {erro && (
              <p
                role="alert"
                style={{ color: "var(--burgundy)", marginTop: "12px" }}
              >
                {erro}
              </p>
            )}
            <p style={styles.footerInfo}>
              O horário fica reservado imediatamente após a confirmação.
            </p>
          </div>
        </div>
      </section>

      {reservaEmRevisao && <AgendaDialog titulo="Confira seu agendamento" aoFechar={() => setReservaEmRevisao(null)}>
        <p>Revise os dados. O horário só será reservado quando você confirmar.</p>
        <div className="agenda-review"><strong>{reservaEmRevisao.servico}</strong><p>Atendimento para: {reservaEmRevisao.pessoaAtendida}</p><p>{reservaEmRevisao.profissional}</p><p>{reservaEmRevisao.data} · {reservaEmRevisao.horario} às {horarioFinal(reservaEmRevisao.horario, reservaEmRevisao.duracao)}</p><p>{reservaEmRevisao.duracao} · {reservaEmRevisao.valor}</p></div>
        {erro && <p className="agenda-error" role="alert">{erro}</p>}
        <div className="agenda-dialog-actions"><button autoFocus type="button" onClick={() => { setReservaEmRevisao(null); setErro(''); }}>Refazer agendamento</button><button type="button" className="btn-burgundy" onClick={confirmarAgendamento}>Confirmar agendamento</button></div>
      </AgendaDialog>}
      {reservaConfirmada && <AgendaDialog titulo="Agendamento confirmado!" aoFechar={() => setReservaConfirmada(null)}>
        <p role="status">Seu horário foi reservado com sucesso.</p><div className="agenda-review"><strong>{reservaConfirmada.servico}</strong><p>Atendimento para: {reservaConfirmada.pessoaAtendida}</p><p>{reservaConfirmada.profissional}</p><p>{reservaConfirmada.data} · {reservaConfirmada.horario} às {horarioFinal(reservaConfirmada.horario, reservaConfirmada.duracao)}</p></div>
        <div className="agenda-dialog-actions"><button type="button" autoFocus onClick={() => setReservaConfirmada(null)}>Fechar</button>{aoVerMeusAgendamentos && <button type="button" className="btn-burgundy" onClick={aoVerMeusAgendamentos}>Ver meus agendamentos</button>}</div>
      </AgendaDialog>}
      {/* ==================== MODAL: MEUS AGENDAMENTOS ==================== */}
      {modalAberto && (
        <div style={styles.modalBackdrop} onClick={() => setModalAberto(false)}>
          <div style={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <span style={styles.kicker}>HISTÓRICO E RESERVAS</span>
                <h3 style={styles.modalTitle}>Meus agendamentos</h3>
              </div>

              <button
                onClick={() => setModalAberto(false)}
                style={styles.closeModalBtn}
              >
                ✕
              </button>
            </div>

            {meusAgendamentos.length === 0 ? (
              <p style={styles.emptyModalText}>
                Você ainda não possui horários agendados.
              </p>
            ) : (
              <div style={styles.bookingsList}>
                {meusAgendamentos.map((ag) => {
                  const isConfirmado = ag.status === "Confirmado";
                  return (
                    <div key={ag.id} style={styles.bookingItem}>
                      <div>
                        <strong style={styles.bookingService}>
                          {ag.servico}
                        </strong>
                        <span style={styles.bookingDetails}>
                          {ag.profissional} • {ag.data} às {ag.horario} •{" "}
                          {ag.valor}
                        </span>
                      </div>

                      <div style={styles.bookingActions}>
                        <span
                          style={
                            isConfirmado
                              ? styles.pillConfirmed
                              : styles.pillCompleted
                          }
                        >
                          {ag.status}
                        </span>


                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  pageWrapper: {
    backgroundColor: "var(--bg-page)",
    minHeight: "calc(100vh - 80px)",
  },
  topHeader: {
    backgroundColor: "#ffffff",
    borderBottom: "1px solid var(--border-warm)",
    padding: "52px 0 0",
  },
  topHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    marginBottom: "28px",
  },
  kicker: {
    display: "inline-block",
    fontSize: "0.72rem",
    fontWeight: 700,
    letterSpacing: "0.14em",
    color: "var(--burgundy)",
    marginBottom: "4px",
  },
  pageTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "2.35rem",
    color: "var(--espresso)",
    lineHeight: 1.15,
  },
  pageSubtitle: {
    fontSize: "0.96rem",
    color: "var(--text-muted)",
    marginTop: "4px",
  },
  myBookingsBtn: {
    backgroundColor: "#ffffff",
    color: "var(--espresso)",
    border: "1.5px solid var(--espresso)",
    padding: "11px 18px",
    borderRadius: "10px",
    fontSize: "0.84rem",
    fontWeight: 700,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
  },
  countBadge: {
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontSize: "0.75rem",
    padding: "2px 8px",
    borderRadius: "999px",
  },
  stepperRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "20px",
  },
  stepItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    paddingBottom: "16px",
    borderBottomWidth: "3px", borderBottomStyle: "solid", borderBottomColor: "transparent",
  },
  stepDone: {
    borderBottomColor: "var(--gold)",
  },
  stepActive: {
    borderBottomColor: "var(--burgundy)",
  },
  stepCircleDone: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    backgroundColor: "var(--gold)",
    color: "var(--espresso)",
    fontWeight: 700,
    fontSize: "0.82rem",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepCircleActive: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontWeight: 700,
    fontSize: "0.82rem",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepCircleIdle: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    backgroundColor: "var(--bg-cream)",
    border: "1px solid var(--border-warm)",
    color: "var(--text-muted)",
    fontWeight: 700,
    fontSize: "0.82rem",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepTitle: {
    display: "block",
    fontSize: "0.88rem",
    color: "var(--espresso)",
  },
  stepDesc: {
    display: "block",
    fontSize: "0.76rem",
    color: "var(--text-muted)",
  },
  mainSection: {
    padding: "36px 0 60px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid var(--border-warm)",
    borderRadius: "var(--radius-lg)",
    padding: "26px",
    boxShadow: "0 8px 24px rgba(17, 18, 20, 0.04)",
  },
  cardHighlighted: {
    border: "1.5px solid var(--burgundy)",
    boxShadow: "0 12px 30px rgba(161, 27, 43, 0.08)",
  },
  stepTag: {
    display: "inline-block",
    fontSize: "0.68rem",
    fontWeight: 700,
    letterSpacing: "0.12em",
    color: "var(--burgundy)",
    marginBottom: "4px",
  },
  cardHeading: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.45rem",
    color: "var(--espresso)",
    marginBottom: "20px",
  },
  label: {
    display: "block",
    fontSize: "0.84rem",
    fontWeight: 600,
    color: "var(--espresso)",
    marginBottom: "8px",
  },
  specialistCard: {
    backgroundColor: "var(--bg-cream)",
    border: "1.5px solid var(--gold)",
    borderRadius: "12px",
    padding: "14px 16px",
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "14px",
  },
  avatarCircle: {
    width: "48px",
    height: "48px",
    borderRadius: "10px",
    backgroundColor: "var(--espresso)",
    color: "var(--gold)",
    fontFamily: "'Playfair Display', serif",
    fontWeight: 700,
    fontSize: "1.1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  specialistName: {
    display: "block",
    fontSize: "0.98rem",
    color: "var(--espresso)",
  },
  specialistRole: {
    display: "block",
    fontSize: "0.8rem",
    color: "var(--text-muted)",
    marginBottom: "5px",
  },
  activePill: {
    display: "inline-block",
    backgroundColor: "#ffffff",
    border: "1px solid var(--gold)",
    color: "var(--espresso)",
    fontSize: "0.68rem",
    fontWeight: 700,
    padding: "2px 8px",
    borderRadius: "999px",
  },
  checkMark: {
    color: "var(--burgundy)",
    fontWeight: 700,
    fontSize: "1.1rem",
  },
  helperNote: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
    lineHeight: 1.5,
  },
  calendarHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
  },
  monthTitle: {
    fontSize: "0.98rem",
    color: "var(--espresso)",
  },
  monthArrow: {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    backgroundColor: "var(--bg-cream)",
    color: "var(--espresso)",
    fontSize: "1.2rem",
    cursor: "pointer",
  },
  monthArrowDisabled: {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    backgroundColor: "var(--bg-page)",
    color: "#c4cbd4",
    fontSize: "1.2rem",
    cursor: "not-allowed",
  },
  weekDayLabel: {
    textAlign: "center",
    fontSize: "0.75rem",
    fontWeight: 600,
    color: "var(--text-muted)",
  },
  dayDisabled: {
    height: "38px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#f2f3f5",
    color: "#b1bac5",
    fontSize: "0.85rem",
    cursor: "not-allowed",
  },
  dayAvailable: {
    height: "38px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    backgroundColor: "var(--bg-cream)",
    color: "var(--espresso)",
    fontSize: "0.86rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  daySelected: {
    height: "38px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontSize: "0.86rem",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 10px rgba(161, 27, 43, 0.25)",
  },
  slotsSection: {
    marginTop: "22px",
    paddingTop: "18px",
    borderTop: "1px solid var(--border-warm)",
  },
  slotsHeading: {
    display: "block",
    fontSize: "0.92rem",
    color: "var(--espresso)",
    marginBottom: "4px",
  },
  slotsHint: {
    fontSize: "0.84rem",
    color: "var(--text-muted)",
    marginBottom: "12px",
  },
  slotBtn: {
    padding: "9px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    backgroundColor: "var(--bg-page)",
    color: "var(--espresso)",
    fontSize: "0.85rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  slotBtnSelected: {
    padding: "9px",
    borderRadius: "8px",
    border: "1px solid var(--gold)",
    backgroundColor: "var(--gold)",
    color: "var(--espresso)",
    fontSize: "0.85rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  advanceNote: {
    display: "block",
    fontSize: "0.76rem",
    color: "var(--text-muted)",
    marginTop: "14px",
  },
  scissorsBadge: {
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    backgroundColor: "var(--bg-cream)",
    border: "1px solid var(--border-warm)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.1rem",
    marginBottom: "18px",
  },
  summaryList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    paddingBottom: "16px",
    borderBottom: "1px solid var(--border-warm)",
  },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.9rem",
  },
  summaryLabel: {
    color: "var(--text-muted)",
  },
  summaryValue: {
    color: "var(--espresso)",
  },
  summaryPlaceholder: {
    color: "var(--burgundy)",
    fontWeight: 600,
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "16px 0 20px",
  },
  totalLabel: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: "var(--espresso)",
  },
  totalPrice: {
    fontSize: "1.35rem",
    color: "var(--burgundy)",
  },
  confirmBtnDisabled: {
    width: "100%",
    padding: "14px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#dce1e7",
    color: "#6a7481",
    fontSize: "0.84rem",
    fontWeight: 700,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    cursor: "not-allowed",
  },
  confirmBtnActive: {
    width: "100%",
    padding: "14px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontSize: "0.84rem",
    fontWeight: 700,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    cursor: "pointer",
    boxShadow: "0 6px 16px rgba(161, 27, 43, 0.25)",
  },
  footerInfo: {
    textAlign: "center",
    fontSize: "0.78rem",
    color: "var(--text-muted)",
    marginTop: "12px",
  },
  modalBackdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(17, 18, 20, 0.55)",
    backdropFilter: "blur(3px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    zIndex: 200,
  },
  modalBox: {
    backgroundColor: "#ffffff",
    borderRadius: "var(--radius-lg)",
    border: "1px solid var(--border-warm)",
    borderTop: "4px solid var(--gold)",
    width: "100%",
    maxWidth: "580px",
    padding: "28px 32px",
    boxShadow: "0 24px 48px rgba(17, 18, 20, 0.22)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "20px",
  },
  modalTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.65rem",
    color: "var(--espresso)",
  },
  closeModalBtn: {
    width: "34px",
    height: "34px",
    borderRadius: "8px",
    border: "1px solid var(--border-warm)",
    backgroundColor: "var(--bg-cream)",
    color: "var(--espresso)",
    fontWeight: 700,
    cursor: "pointer",
  },
  emptyModalText: {
    color: "var(--text-muted)",
    textAlign: "center",
    padding: "24px 0",
  },
  bookingsList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    maxHeight: "340px",
    overflowY: "auto",
  },
  bookingItem: {
    backgroundColor: "var(--bg-cream)",
    border: "1px solid var(--border-warm)",
    borderRadius: "12px",
    padding: "14px 18px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  bookingService: {
    display: "block",
    fontSize: "0.98rem",
    color: "var(--espresso)",
    marginBottom: "2px",
  },
  bookingDetails: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
  },
  bookingActions: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  pillConfirmed: {
    backgroundColor: "var(--burgundy)",
    color: "#ffffff",
    fontSize: "0.74rem",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: "999px",
  },
  pillCompleted: {
    backgroundColor: "var(--espresso)",
    color: "var(--gold)",
    fontSize: "0.74rem",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: "999px",
  },
  cancelLink: {
    background: "none",
    border: "none",
    color: "var(--burgundy)",
    fontSize: "0.78rem",
    fontWeight: 700,
    textDecoration: "underline",
    cursor: "pointer",
  },
};

