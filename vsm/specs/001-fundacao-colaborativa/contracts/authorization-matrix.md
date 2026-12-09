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
| Conceder permissão adicional | Somente titular da permissão | Não | Não |
| Revogar permissão adicional | Somente concedente ativo autorizado | Não | Não |
| Emissão de convite para novo consultor | Somente titular da permissão | Não | Não |
| Solicitar exclusão própria | Permitido | Permitido | Permitido |

## Permissão adicional

- first origin: concedida pelo procedimento inicial protegido;
- successors: podem receber autoridade independente;
- ordinary recipients: exatamente um concedente ativo;
- no cross-journey/client access is granted by this permission;
- no automatic profile elevation.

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
- token expirado ou revogado durante sessão ativa.

## Atualização efetiva durante sessão ativa

Cada operação deve consultar autorização vigente no backend.
Mudança de permissões não depende de novo login.
Tokens podem continuar para identidade, mas não substituem avaliação atual.
