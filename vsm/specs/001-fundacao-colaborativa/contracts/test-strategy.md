# Estratégia de testes

## Obrigação constitucional

Testes automatizados são obrigatórios quando tecnicamente viáveis.
Mudanças comportamentais usam test-first.
Exceções ficam no registro de exceções e exigem aprovação.

## Pirâmide

### Testes unitários: Vitest e Pytest

- entidades e transições;
- validação de formatos i18n;
- serialização, fallback e UTC;
- matriz de autorização pura;
- estados da exclusão;
- regras de convites;
- hierarquia e prevenção de ciclos;
- minimização e mascaramento.

### Testes de integração

- Supabase Auth;
- PostgreSQL/RLS;
- migrações;
- FastAPI;
- Google;
- recuperação de senha;
- convites individuais e compartilháveis;
- concessão/revogação;
- cascata;
- concorrência;
- exclusão externa;
- retenção e auditoria.

### Testes ponta a ponta: Playwright

- login e logout;
- recuperação de senha;
- convite e aceitação;
- cadastro e administração de clientes;
- criação e administração de jornadas;
- convite de participantes;
- alteração de idioma;
- acesso indevido;
- solicitação e estados de exclusão;
- sucessão do último titular.

## Testes negativos de autorização

Cobrem ações indevidas para todos os perfis, clientes e jornadas.
São obrigatórios tanto no backend quanto no banco.

## Concorrência

Casos planejados:

- duas concessões simultâneas;
- revogação e operação simultânea;
- exclusão e uso ativo;
- sucessão e exclusão simultâneas;
- revogação em cascata com falha intermediária;
- link compartilhável usado por duas identidades;
- aceite simultâneo da mesma identidade.

## Recuperação de falhas

Cada operação longa deve possuir estado durável e retomada idempotente.
Falha não pode duplicar participação, conceder privilégio indevido ou deixar zero titulares.

## Internacionalização

- pt-BR padrão;
- preferência individual;
- fallback;
- Unicode;
- timezone;
- datas, números e moedas;
- convites e notificações.

## Privacidade

- dados sintéticos;
- ausência de dados reais em testes;
- sem credenciais em logs;
- minimização;
- mascaramento;
- remoção de dados temporários;
- retenção;
- falhas de integração externa.

## Rastreabilidade

Cada requisito FR/NFR e cenário AC será associado a:

- teste unitário;
- teste integração;
- teste e2e, quando aplicável;
- migração/política RLS;
- contrato de interface.
