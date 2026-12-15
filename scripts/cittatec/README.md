# Contrato normalizado Cittatec

Esta pasta prepara a etapa de validação do Radar sem depender das credenciais ainda pendentes.

## O que existe

- \`validate_snapshot.py\`: valida estrutura, IDs externos, referências entre matérias/sessões/parlamentares, status, datas, URLs oficiais, presenças e votos.
- \`fixtures/valid_snapshot.json\`: exemplo inteiramente sintético.
- \`tests/test_validate_snapshot.py\`: testes negativos e positivos do contrato.

## Executar localmente

Na raiz do repositório:

\`\`\`bash
python -m unittest discover -s scripts/cittatec/tests -v
python scripts/cittatec/validate_snapshot.py scripts/cittatec/fixtures/valid_snapshot.json
\`\`\`

## Contrato esperado pelo Radar

O adapter futuro deverá converter a resposta oficial da API para as coleções:

- \`members\`: \`external_id\`, \`name\`, opcionalmente partido e datas de mandato.
- \`sessions\`: \`external_id\`, \`session_type\`, \`held_at\`, \`counts_attendance\`, \`official_url\`.
- \`items\`: \`external_id\`, \`official_number\`, \`item_type\`, \`title\`, data de protocolo, situação canônica, URL oficial e lista \`author_ids\`.
- \`attendances\`: chave externa de sessão, parlamentar e estado oficial de presença.
- \`votes\`: identificador da votação, sessão, matéria, parlamentar, voto e data/hora.

Datas devem manter seu fuso quando a API entregar horário. Situação ausente deve continuar nula/unknown, nunca virar "rejeitada" ou "em andamento" por inferência. O sistema de frequência deverá respeitar sessões que oficialmente não contabilizam presença.

## Limites importantes

- O contrato canônico não afirma que os campos têm esses nomes na API Cittatec.
- O mapeamento de campos e rotas só será escrito após a confirmação da documentação e credenciais autorizadas.
- O validador trabalha offline: não faz chamadas HTTP, não lê secrets, não escreve no Supabase e não publica dados.
- A fixture contém registros fictícios identificados pelo prefixo \`fixture-\`; não importar para qualquer base de produção.
- Links oficiais são limitados aos domínios institucionais conhecidos do projeto. Ampliar essa lista somente após validar os domínios usados pela API.
