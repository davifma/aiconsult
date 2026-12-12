# Matriz de autorização

## Perfis e contexto

Toda decisão usa: identidade + cliente + jornada + perfil + autorização adicional.

| Operação | Consultoria | Governança | Operacional |
|---|---|---|---|
| Ver clientes autorizados | Permitido | Não, exceto regra futura | Não |
| Administrar cliente autorizado | Permitido | Não | Não |
| Criar jornada em cliente autorizado | Permitido | Não | Não |
| Administrar jornada associada | Permitido | Não | Não |
| Incluir consultor em jornada | Permitido, com participação autorizada | Não | Não |
| Convidar participantes Governança/Operacional | Permitido na jornada administrada | Não | Não |
| Aprovar solicitação de ingresso | Consultor administrador da jornada | Não | Não |
| Revogar convite de jornada | Consultor administrador da jornada | Não | Não |
| Atualizar dados básicos próprios | Permitido | Permitido | Permitido |
| Consultar jornadas próprias | Permitido pela participação | Permitido pela participação | Permitido pela participação |
| Consultar nome e situação dos consultores cadastrados na tela Consultores | Qualquer consultor ativo (`AMB-09`, `FR-035G`), somente leitura, sem conceder permissões administrativas nem acesso a clientes, jornadas ou informações privadas | Não | Não |
| Consultar pessoas convidadas ainda não cadastradas na tela Consultores | Somente o respectivo emissor enquanto titular ativo de `incluir consultores` (`AMB-07`, `AMB-09`, `FR-035G`) | Não | Não |
| Emissão, consulta de detalhes, histórico de convites, geração de novo link e revogação de convite de novo consultor | Somente titular ativo de `incluir consultores` (detalhes, histórico, novo link e revogação restritos exclusivamente aos convites que ele próprio emitiu — `AMB-07`, `AMB-09`) | Não | Não |
| Reemitir convite (`Convidar novamente`) para pessoa elegível | Somente titular ativo de `incluir consultores` (`AMB-10`, `FR-031G`, `FR-031I`): revoga atomicamente apenas eventual pendente do próprio operador; bloqueado para consultor ativo, desativado ou pendente de outro emissor | Não | Não |
| Consultar histórico de concessão e revogação de permissões adicionais | Somente titulares ativos da respectiva permissão adicional (`incluir` ou `desativar` consultores — `AMB-09`, `FR-035F`) | Não | Não |
| Consultar histórico de desativação/reativação e justificativas de desativação | Somente titulares ativos de `desativar consultores` (`AMB-09`, `FR-035F`) | Não | Não |
| Conceder permissão adicional (`incluir` ou `desativar` consultores) | Somente titular ativo da mesma permissão adicional | Não | Não |
| Revogar permissão adicional (`incluir` ou `desativar` consultores) | Somente concedente original ainda autorizado daquela permissão | Não | Não |
| Desativar outro consultor | Somente titular ativo de `desativar consultores` (inclusive sobre titular de `incluir consultores` ou sobre seu próprio concedente direto/indireto, mediante aviso prévio de autoperda e proteção pós-cascata — `AMB-05`) | Não | Não |
| Autodesativar próprio cadastro de consultor | Qualquer consultor ativo (`AMB-02`), respeitando proteção pós-cascata dos últimos titulares e continuidade de clientes/jornadas ativos | Não | Não |
| Reativar consultor desativado | Qualquer titular ativo de `desativar consultores` (`AMB-01`), com justificativa/confirmação e sem restaurar permissões ou acessos anteriores | Não | Não |
| Solicitar exclusão própria | Permitido (preservado inclusive após desativação do cadastro de consultor — `AMB-06`) | Permitido | Permitido |

## Permissões adicionais independentes (`incluir consultores` e `desativar consultores`)

- independência estrita: possuir uma das permissões adicionais não concede a outra nem cria superadministrador implícito (`FR-036`);
- first origin: o consultor inicial recebe origem em ambas pelo procedimento inicial protegido (`FR-007-01`, `RD01`); novos consultores não recebem nenhuma automaticamente (`FR-007-02`, `RD02`);
- successors: recebem autoridade independente por permissão (`AMB-04`, `FR-036D`);
- ordinary recipients: exatamente um concedente ativo por consultor **e por permissão**;
- proteção pós-cascata: nenhuma revogação, desativação, autodesativação ou exclusão pode deixar `0` titulares ativos de `incluir consultores` ou `0` titulares ativos de `desativar consultores` considerando o estado resultante após as cascatas (`FR-011C`, `RD05`, `AMB-05`);
- no cross-journey/client access is granted by either permission;
- no automatic profile elevation;
- desativação afeta exclusivamente o perfil Consultoria, preservando participações legítimas nos perfis Governança e Operacional, `Meu perfil` e exclusão de conta (`AMB-06`).

## Visibilidade granular, consolidação autorizada e reforço em camadas (`AMB-07`, `AMB-09`, Princípios XX e XXI)

- **Escopo de consolidação visual**: resumos, contadores (`status_counts`), filtros por situação, paginação e detalhes da tela **Consultores** consideram **exclusivamente** os registros que o operador está autorizado a consultar.
- **Proteção de dados privados**: a leitura de nome e situação de consultores cadastrados por consultor ativo sem permissões adicionais **não** expõe e-mail privado, convites, justificativas de desativação, concessões de permissões, clientes nem jornadas.
- **Garantia nas camadas responsáveis**: toda regra de visibilidade, filtro, elegibilidade e negação é imposta obrigatoriamente nas camadas de **Negócio** e **Dados/RLS**, nunca exclusivamente na Camada de Apresentação (`FR-028`, `NFR-031`).

## Denials obrigatórios

Testes negativos devem cobrir:

- perfil Consultoria em outro cliente;
- participante em outra jornada do mesmo cliente;
- consultor sem permissão tentando convidar consultor;
- consultor revogando concessão não concedida por ele;
- Governança ou Operacional tentando operação de Consultoria;
- destinatário incorreto aceitando convite;
- convite expirado ou revogado;
- solicitação aguardando aprovação acessando dados protegidos;
- participante tentando alterar permissão;
- usuário desautenticado acessando endpoints protegidos;
- token expirado ou revogado durante sessão ativa;
- titular de `incluir consultores` tentando consultar detalhes, gerar novo link ou revogar convite emitido por outro titular (`AMB-07`, `FR-031C`);
- tentativa de gerar novo link em convite aceito, revogado ou expirado (`FR-031F`) ou usar token antigo após geração de novo link (`FR-031D`);
- titular apenas de `incluir consultores` tentando desativar ou reativar consultores ou conceder `desativar consultores` (e vice-versa — `FR-036`);
- consultor desativado tentando acessar qualquer endpoint da Área da Consultoria em sessão ativa ou nova (`RD07`);
- desativação/autodesativação que deixaria cliente ativo ou jornada ativa sem consultor ativo (`RD11`, `AMB-03`) ou deixaria `0` titulares ativos pós-cascata em qualquer das duas permissões (`FR-011C`, `RD05`, `AMB-05`);
- consultor reativado tentando acessar clientes, jornadas ou permissões anteriores sem nova concessão explícita (`RD14`);
- consultor ativo sem permissão de incluir tentando visualizar convidados não cadastrados, histórico de convites, contadores de convites ou acionar `Convidar novamente` (`AMB-07`, `AMB-09`, `AMB-10`);
- consultor sem permissão de desativar tentando consultar histórico de desativação/reativação ou justificativas de desativação (`AMB-09`, `FR-035F`);
- consultor sem titularidade ativa de uma permissão adicional tentando consultar histórico de concessão/revogação daquela permissão (`AMB-09`, `FR-035F`);
- tentativa de `Convidar novamente` sobre consultor ativo, sobre consultor desativado (exigindo reativação `FR-036A`) ou sobre destinatário com convite pendente emitido por outro operador (bloqueio `409` sem revelar dados privados do outro emissor — `AMB-10`, `FR-031I`).

## Atualização efetiva durante sessão ativa

Cada operação deve consultar autorização vigente no backend.
Mudança de permissões não depende de novo login.
Tokens podem continuar para identidade, mas não substituem avaliação atual.
