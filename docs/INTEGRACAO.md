# Integração — 05/12/2026

O React utiliza a versão atualizada do Java e o MySQL local. Nesta etapa foram autorizados ajustes pontuais no Java original. Veja [ATUALIZACAO-2026-12-05.md](ATUALIZACAO-2026-12-05.md) para os arquivos alterados, o banco e os testes.

## Execução local

O front usa `VITE_API_URL=/api`; o proxy do Vite encaminha para `http://localhost:8080`. Site: `http://127.0.0.1:5173/`.

O Java atualizado exige `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET`. O iniciador local carrega credenciais protegidas fora dos repositórios e executa o artefato compilado da revisão de 05/12. Não publique os arquivos de credenciais nem o backup do banco. Alterações futuras no Java exigem recompilar o artefato usado pelo iniciador.

## Contratos usados pelo front

| Operação | Endpoint / comportamento |
| --- | --- |
| Cadastro, login e logout | `POST /clientes`, `/clientes/login`, `/clientes/logout` |
| Perfil | `GET /clientes/{id}`, `PUT /clientes/{id}` |
| Clientes administrativos | `GET /clientes`, `DELETE /clientes/{id}` para desativar |
| Funcionários | `GET/POST /funcionarios`, `PUT/DELETE /funcionarios/{id}` |
| Catálogo público | `GET /servicos`, `GET /servicos/{id}` sem login |
| Gravar serviço | `POST /servicos`, `PUT /servicos/{id}` com tipoServico, valor, descricao e destaque |
| Vínculos | `GET /servicos-funcionarios/funcionario/{id}`, `POST /servicos-funcionarios` |
| Editar/remover vínculo | `PUT/DELETE /servicos-funcionarios/funcionario/{funcionarioId}/servico/{servicoId}` |
| Dependentes do titular | `GET /dependentes/usuario/{usuarioId}` |
| Criar dependente | `POST /dependentes`: nome, parentesco, dataNascimento e fkUsuario |
| Reservas | `GET/POST /agendamentos` |
| Mudar status | `PATCH /agendamentos/{id}/status` com status |

A duração do vínculo é enviada como `HH:mm:ss` e convertida para minutos na interface. O identificador composto do vínculo substitui o antigo ID isolado. A consulta mantém também serviços antigos para reconstruir reservas do histórico.

O Java cria a reserva como Pendente. Após a confirmação do cliente, o front cria a reserva e solicita Confirmado pelo PATCH. Se a segunda operação falhar, informa que a reserva ficou pendente, sem apresentar confirmação falsa. Cancelamento e conclusão também usam PATCH, evitando enviar datas antigas ao DTO de atualização completa.

## Dependentes e destaques

No perfil do cliente, o cadastro de dependente exige nome, parentesco e nascimento até hoje. A API vincula o cadastro ao titular autenticado. No agendamento, “Para quem é o atendimento?” oferece o titular e seus dependentes. O payload contém fkDependente; o titular continua responsável pela reserva. A confirmação e a agenda distinguem quem será atendido.

Descrição e destaque dos serviços são persistidos no banco. A criação/edição permite marcar até três destaques; o Java também rejeita um quarto. Para substituir um com as três vagas ocupadas, a janela do formulário permite escolher qual sairá. A escolha é aplicada apenas ao salvar, liberando primeiro a vaga na API. A home consulta os mesmos destaques mesmo sem login. Sem API disponível há um catálogo local de contingência, que não comprova persistência.

É possível cadastrar um serviço apenas no catálogo, sem profissional. Para liberar horários, atribua um profissional ativo e informe a duração real. Os 12 serviços da tabela do salão permanecem visíveis; os três serviços antigos foram preservados no banco para o histórico.

## Sessão, persistência e limites

As requisições enviam o cookie HttpOnly com `credentials: include`. O token não fica no localStorage/sessionStorage; somente o ID do usuário é usado como indicação para restaurar a sessão, validada pela API. O cadastro público agora define cliente no Java e o login rejeita conta inativa, mudanças que já vieram na versão recebida.

A autenticação genérica do Java ainda precisa de autorização por papel e proprietário em todas as operações. Ocultar opções no React não garante essa proteção.

Ainda há limitações:

- A nova tabela Cancelamento não está ligada aos endpoints: o motivo exigido pelo front nas duas horas finais ainda não é persistido pelo Java.
- Bloqueio_salao já existe no banco, mas faltam endpoints e integração para bloquear dia/faixa. A interface não simula sucesso.
- Dependentes têm consulta e criação; edição e remoção ainda não têm rotas na versão revisada.
- A versão recebida já valida sobreposição por duração. Expediente, almoço e concorrência ainda precisam ser garantidos pelo servidor; a reconsulta do front não é uma transação.
- O limite de três destaques é validado por contagem no Java; alterações simultâneas por administradores ainda exigem proteção transacional.
- A duração histórica não é congelada no agendamento. A interface usa os vínculos atuais e uma estimativa quando a duração não está disponível. O preço unitário já é copiado para ItemServico na criação; a atualização completa da reserva recria os itens com os preços atuais.
- Fotos e categorias de serviço, cargo visual e avatar continuam locais ao navegador. Pausar serviço não tem suporte na API. O modelo novo prevê cargo/especialidade, mas isso não significa que todos os DTOs os persistam.
- Financeiro, gráficos e ocupação continuam demonstrativos. Recuperação automática de senha e envio de contato ainda não possuem integração.
- Reforçar validações de cadastro e autorização no Java continua necessário; as validações do React não substituem as do servidor.

Criação/edição de serviço e funcionário pode exigir múltiplas requisições. Uma falha posterior pode deixar a primeira alteração gravada; a interface informa o erro. Confira antes de repetir.

## Verificação

Nesta revisão: 33 testes de front, build de produção e lint; 100 testes Java (97 existentes e 3 novos). No navegador com API/MySQL reais: cadastro de dependente com nascimento, seleção no agendamento, confirmação, cancelamento, troca de destaques e consulta anônima após recarga. O vínculo temporário de teste foi removido e os destaques originais restaurados. A reserva fictícia ficou cancelada no histórico. Isso não valida funcionalidades ainda ausentes listadas acima.

