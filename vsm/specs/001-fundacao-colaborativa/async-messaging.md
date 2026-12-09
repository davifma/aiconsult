# Estratégia de processamento assíncrono e mensagens

## Estratégia recomendada

Usar PostgreSQL como suporte ao estado durável das operações antes de introduzir infraestrutura adicional.
Convites, recuperação de senha, notificações e exclusões devem representar tarefas persistentes,
com estado, tentativa, próxima tentativa, idempotency key e resultado.

O backend pode processar lotes em uma operação controlada ou endpoint administrativo interno.
O Render Free não será considerado um worker contínuo porque os serviços gratuitos podem hibernar.

## Operações

### Convites e notificações

- criar registro durável antes do envio;
- usar destinatário autenticado ou identificador protegido;
- não incluir credenciais ou dados pessoais desnecessários;
- operar com estado pendente, enviado, falha e concluído;
- repetir somente após backoff definido no planejamento técnico;
- verificar idempotência pelo convite e pelo destinatário;
- expiração e revogação bloqueiam o uso.

### Recuperação de senha

- gerar token de uso único com expiração;
- armazenar apenas representação protegida;
- confirmar identidade por canal seguro;
- nunca confirmar por resposta se a conta existe;
- invalidar sessões relevantes conforme decisão aprovada.

### Exclusão automatizada

- solicitar e confirmar;
- persistir a solicitação em um dos cinco estados;
- processar serviços externos e backup em etapas idempotentes;
- registrar falha recuperável;
- retomar sem duplicar ou reintroduzir dados;
- comunicar o estado sem dados desnecessários.

## Alternativas avaliadas

### PostgreSQL como job log

Adequado para MVP e validação local.

Limitações: não substitui scheduler externo, worker contínuo ou garantia de entrega de mensagens.

### GitHub Actions agendado

Não é adequado como mecanismo principal de usuário real:

- requer secrets fora do repositório;
- execução não é garantida como tempo real;
- não é adequado para recuperação de dados sensíveis.

### Serviços gratuitos de fila ou e-mail

Não serão selecionados nesta etapa.
Exigem configuração externa e podem alterar custos, envios, privacidade e retenção.

## Decisão atual

Para desenvolvimento e validação local:

- estados duráveis no PostgreSQL;
- execução em lote pelo backend ou processo controlado;
- retries idempotentes no backend;
- mensagens simuladas em ambiente de teste;
- nenhum mecanismo artificial para contornar hibernação.

Para publicação com usuários reais:

- a adequação deve ser aprovada após validar provedores, backup, retomada e capacidade;
- Render Free não é presumido suficiente;
- nenhuma contratação automática é autorizada.
