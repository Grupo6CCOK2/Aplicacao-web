# Atualização de 05/12/2026

## Como usar

1. Cliente: abra o perfil, cadastre o dependente com nome, parentesco e nascimento. Depois, em Agendar, escolha a pessoa em “Para quem é o atendimento?”. A conta do titular continua responsável.
2. Administrador: em Serviços, crie/edite um serviço e marque “Destaque na home”. Há até três vagas; desmarque um atual antes de escolher outro. Os destaques são compartilhados pelo servidor, inclusive para visitantes sem login.
3. Para liberar reservas de um serviço, escolha um profissional e informe a duração. É possível salvar somente no catálogo sem atribuir profissional.

## O que alterei no Java original

Pasta-base: `D:\Importante\Programação\Java\src\main\java\com\school\sptech\HaxaBack`.

| Arquivos relativos à pasta-base | Alteração |
| --- | --- |
| `entity/Dependente.java` | Campo LocalDate dataNascimento ligado à coluna dt_nascimento. |
| `dto/DependenteRequestDto.java` | Recebe nascimento, obrigatório e até a data atual, com @NotNull e @PastOrPresent. |
| `dto/DependenteResponseDto.java` | Devolve nascimento ao front. |
| `mapper/DependenteMapper.java` | Transfere nascimento entre DTO e entidade nos dois sentidos. |
| `entity/Servico.java` | Campos descricao e destaque, já previstos no modelo do banco. |
| `dto/ServicoRequestDto.java` | Recebe descrição de até 45 caracteres e destaque booleano. |
| `dto/ServicoResponseDto.java` | Devolve descrição e destaque ao front. |
| `mapper/ServicoMapper.java` | Inclui os dois campos no mapeamento de entrada e saída. |
| `repository/ServicoRepository.java` | Consulta a quantidade de serviços em destaque. |
| `service/ServicoService.java` | Verifica o limite de três ao cadastrar/editar; permite manter um destaque existente e rejeita um quarto com HTTP 409. |
| `config/SecurityConfiguracao.java` | Libera somente GET de serviços para a home carregar o catálogo sem login; gravações continuam autenticadas. |

Adicionei também `src/test/java/com/school/sptech/HaxaBack/service/IntegracaoCamposNovosTest.java`, com três testes cobrindo os campos novos e o limite de destaques. São 11 arquivos de produção e 1 de teste. Mantive a arquitetura, os nomes e os construtores anteriores usados pelo projeto. Não inseri credenciais em application.properties.

O caminho dos dados continua o mesmo: React envia JSON, o DTO recebe e valida, o mapper transforma em entidade, o service aplica a regra e o repository grava no banco. A resposta percorre entidade → mapper → DTO → React. A data de nascimento precisava atravessar todas essas etapas para sobreviver à recarga. O destaque também precisava ficar no servidor para aparecer igual em computadores diferentes.

## O que já veio no Java atualizado

Não são mudanças minhas: cadastro público definindo cliente automaticamente, rejeição de login inativo, cadastro/consulta de dependentes, duração de serviço por funcionário como TIME, identificação composta dos vínculos, validação de sobreposição e PATCH específico de status. Adaptei o React a esses contratos.

O PATCH é usado para confirmar, cancelar e concluir, sem reenviar a data antiga pela atualização completa. A reserva nasce Pendente no Java e o front solicita Confirmado quando o cliente conclui a confirmação.

## Banco de dados

O SQL `script_DER_V3.sql` ainda descreve uma versão anterior. O modelo mais recente encontrado na pasta Banco-de-dados foi `DER_v3_versao2.mwb`; usei seus campos novos como referência para uma migração incremental do MySQL local, preservando os registros.

Incluídos nascimento de dependentes, descrição/destaque de serviço, cargo/especialidade de funcionário, tabelas Cancelamento e Bloqueio_salao e o vínculo opcional de bloqueio em Agendamento. A tabela Servico_func foi preparada com chave composta e duração TIME conforme o Java recebido, copiando os quatro vínculos legados. A antiga ServicoFunc foi preservada. Os destaques iniciais são Corte Masculino, Corte Feminino e Corte Infantil.

Não apliquei cegamente relações obrigatórias incompatíveis com os endpoints: uma reserva normal não exige bloqueio. Foram preservadas também a relação de funcionário já usada nas reservas, os nomes de colunas compatíveis com o Java e Sessao.jti. Dependentes antigos sem nascimento continuam sem data; não inventei datas.

Arquivos locais de operação ficam em `C:\Users\smg\Documents\Codex\2026-11-14\ago\work\mysql-local\update-20261205`:

- `HexaDevs2-before.sql`: backup completo anterior à migração; contém dados de contas e não deve ser publicado.
- `migracao-modelo-v3-versao2.sql`: alterações aplicadas ao banco local.
- `original-java`: cópia anterior dos arquivos alterados.
- `java-alteracoes.json`: lista dos 12 arquivos Java alterados/adicionados.
- `Iniciar-API.ps1`: execução do artefato validado usando variáveis de ambiente e credenciais locais protegidas.

Os arquivos SQL e MWB do repositório Banco-de-dados foram preservados. A migração atualiza esta instância local; outros computadores precisam aplicar uma migração compatível em seus próprios bancos. O iniciador geral foi atualizado para usar o novo artefato. Alterar o fonte Java depois exige recompilar para refletir no servidor iniciado por ele.

## Verificação e limites

Passaram 100 testes Java (97 existentes e 3 novos), 33 testes do React, lint e build de produção. Conferi que os 12 fontes alterados do Java original correspondem à cópia compilada.

No navegador, com API/MySQL reais: cadastro de dependente com nascimento, escolha desse dependente, agendamento confirmado, cancelamento pelo PATCH, alteração de destaques, recarga da home sem login e permanência na aba Serviços após salvar. O vínculo temporário usado para testar um serviço foi removido; os destaques iniciais foram restaurados. Dois dependentes fictícios foram criados na conta de teste e o agendamento fictício ficou Cancelado no histórico. Nenhuma reserva real foi cancelada nesta verificação.

Criar uma tabela não cria automaticamente uma funcionalidade: Cancelamento e Bloqueio_salao ainda não têm integração nos endpoints. Motivos ainda não são persistidos, bloqueios ainda não são executáveis e dependentes não têm editar/remover. As regras de autorização e concorrência também precisam de trabalho no Java. Financeiro continua demonstrativo, fotos/categorias continuam locais e os serviços precisam de duração/profissional reais para liberar horários. Veja [INTEGRACAO.md](INTEGRACAO.md) para a lista completa.
