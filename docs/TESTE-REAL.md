# Teste com API e MySQL reais — 02/12/2026

## Ambiente

- React/Vite do projeto HexaDevs em http://127.0.0.1:5173/.
- Proxy /api do Vite encaminhando as requisições para a API na porta 8080.
- Java executado por uma cópia em C:\Users\smg\Documents\Codex\2026-11-14\ago\work\mysql-local\java-check. O código e as configurações originais não foram alterados.
- MySQL local 8.4.13, porta 3306, banco HexaDevs2.
- Dados fictícios: uma conta de cliente e duas reservas criadas para teste. As duas reservas terminaram canceladas; nenhum horário de teste ficou ocupado.

## Resultados no navegador

| Fluxo | Resultado observado |
| --- | --- |
| Agendar sem login | Abriu o login |
| Cadastro | Criou a conta pela API; pediu login em seguida |
| Login correto | Cookie de sessão aceito; carregou catálogo e equipe do MySQL |
| Login incorreto | Exibiu erro; não abriu a área interna |
| Reserva | Corte de Cabelo com Carlos Oliveira, 03/12/2026 às 15:45–16:30 |
| Revisão | Opções de refazer e confirmar; confirmação mostrou sucesso |
| Persistência | Após recarregar, a sessão e a reserva foram recuperadas da API |
| Cancelamento | Primeira etapa e segunda confirmação compacta; status Cancelado conferido no MySQL |
| Histórico | Reserva cancelada saiu dos agendamentos em aberto e apareceu no histórico |
| Logout | Encerrou a sessão; novo acesso à área do cliente abriu login |

## Regra das duas horas com HTTP real

O teste automatizado usa o React em JSDOM e um relógio controlado somente dentro do processo de teste. Não altera o relógio do Windows, do Java ou do MySQL. As respostas HTTP não são simuladas: as chamadas passam pelo Vite e chegam à API real.

Para uma reserva às 15:45 de 03/12/2026, o formulário foi aberto às 13:44 e avançou sem motivo, quando ele ainda era opcional. Antes da confirmação final, o relógio do teste passou a 13:46. O React voltou à etapa de motivo obrigatório e bloqueou o envio vazio. Nenhum PUT foi enviado e a consulta real ainda retornou Confirmado.

Após preencher o motivo e confirmar novamente, houve exatamente um PUT; uma nova consulta à API retornou Cancelado. O status também foi conferido no MySQL. O roteiro executado está em C:\Users\smg\Documents\Codex\2026-11-14\ago\work\integration\check-real-api.mjs; ele exige credenciais fictícias por variáveis de ambiente e não é destinado a produção.

## Limites que continuam presentes

- O motivo do cancelamento não tem campo no contrato Java nem no banco atual. Ele aparece somente enquanto o estado da tela é mantido e se perde ao recarregar; o status Cancelado persiste.
- A regra das duas horas é garantida pelo front neste teste. O servidor ainda precisa validar essa regra e as sobreposições pela duração.
- Bloqueios do salão, dependentes e outras operações sem endpoint continuam indisponíveis. Consulte INTEGRACAO.md.
- O catálogo público e os gráficos administrativos ainda têm conteúdo demonstrativo; os dados de reserva após login vieram do banco.
- Não foram testadas todas as escritas administrativas, concorrência entre usuários ou publicação em produção.

## Iniciar novamente

O atalho C:\Users\smg\Documents\Codex\2026-11-14\ago\work\mysql-local\Iniciar-Ambiente-Teste.cmd inicia MySQL, a cópia compilada da API e o Vite. Não é uma instalação como serviço e não configura início automático com o Windows.

A cópia compilada do Java é a validada nesta data. Se o Java original mudar futuramente, a cópia deverá ser atualizada e compilada novamente. Não edite essa cópia como se ela fosse o projeto original.
