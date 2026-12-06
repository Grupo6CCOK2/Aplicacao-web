import { useEffect, useRef, useState } from "react";

export default function RemoveEmployeeDialog({
  funcionario,
  integrado = false,
  aoCancelar,
  aoConfirmar,
}) {
  const dialog = useRef(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      className="employee-remove-dialog"
      ref={dialog}
      aria-labelledby="employee-remove-title"
      onCancel={(e) => {
        e.preventDefault();
        aoCancelar();
      }}
    >
      <h2 id="employee-remove-title">Remover funcionário?</h2>
      <p>
        <strong>{funcionario.nome}</strong> será removido da equipe.
      </p>
      <p>{integrado ? "A remoção será solicitada ao servidor." : "Os agendamentos demonstrativos existentes serão mantidos."}</p>
      {erro && <p className="agenda-error" role="alert">{erro}</p>}
      <div>
        <button type="button" autoFocus onClick={aoCancelar}>
          Manter funcionário
        </button>
        <button type="button" className="btn-burgundy" disabled={enviando} onClick={async () => { if (enviando) return; setEnviando(true); try { const resultado = await aoConfirmar(); if (resultado?.ok === false) setErro(resultado.erro); } catch { setErro('Não foi possível remover o funcionário.'); } finally { setEnviando(false); } }}>
          Remover funcionário
        </button>
      </div>
    </dialog>
  );
}
