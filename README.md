# Radar Passo Fundo

Primeira versão pública para consulta cidadã sobre a composição da Câmara Municipal de Passo Fundo.

## O que esta versão mostra
- Lista dos vereadores titulares e do vereador licenciado conforme a página oficial da Câmara consultada em 14/12/2026.
- Busca por nome ou partido e filtro por situação.
- Acesso ao perfil oficial individual de cada vereador.
- Links para consultar sessões e atas, propostas e registros de votação nas fontes oficiais.

## Limites dos dados
A Câmara publica páginas de sessões, atas e documentos. Nesta versão, ainda não foi validada uma base oficial consolidada com totais individuais de presença, propostas e votos para todos os parlamentares. Esses campos, portanto, não recebem números, estimativas ou zeros.

## Fontes
- Composição e perfis: https://www.camarapf.rs.gov.br/vereador
- Reuniões plenárias: https://www.camarapf.rs.gov.br/plenaria
- Portal Legislativo: https://cmpf.cittatec.com.br/portal-legislativo/
- Legislatura 2025/2028: https://www.camarapf.rs.gov.br/legislatura/view/79/legislatura-20252028-6

## Arquivos
- `index.html`: página pública
- `styles.css`: layout responsivo branco
- `vereadores.js`: composição oficial consultada
- `site.js`: busca e filtros

O projeto é independente e não substitui os portais oficiais.

## Atualização automática e proteção da versão publicada
- O workflow está na branch de prévia e prevê execução diária às 03h15 (horário de Brasília), além de execução manual.
- O agendamento não está ativo em produção: a PR permanece em rascunho e não foi integrada à branch `main`.
- O coletor HTML foi bloqueado com HTTP 403 no ambiente automatizado. A etapa de gravação foi ignorada e os arquivos de dados permaneceram intactos.
- Foi identificada a API OpenAPI da Cittatec usada pelo Portal Legislativo de Passo Fundo. Ela documenta rotas para composição parlamentar, sessões, presenças, quórum e frequência anual.
- A API exige tenant e token Bearer. O fluxo de token anônimo do portal passa por reCAPTCHA; não foi identificado mecanismo autorizado de autenticação servidor-a-servidor.
- Até a Câmara/Cittatec fornecer acesso automatizado oficial e a coleta passar pelos testes de qualidade, nenhuma atualização é publicada.
- Detalhes técnicos e pedido de acesso estão em `docs/integracao-cittatec.md`.

## Painel de execução orçamentária
- A prévia apresenta dados publicados de execução orçamentária por órgão, com seleção de exercício e mês, busca e ordenação.
- Os valores são tratados como acumulados no exercício até o mês selecionado (period_type year_to_date); o percentual exibido é o valor informado no CSV de origem.
- O painel não soma os valores dos órgãos em um total geral.
- Fonte indicada ao público: Portal da Transparência da Prefeitura de Passo Fundo (https://www.pmpf.rs.gov.br/transparencia/).
- A consulta pública usa somente linhas com is_published = true; RLS e privilégio SELECT para anon foram verificados. Nenhuma linha ou valor financeiro foi alterado nesta implementação.


## Teste offline da futura integração Cittatec
- O contrato intermediário e validador estão em `scripts/cittatec/`.
- Fixture exclusivamente sintética; nenhum registro fictício é enviado ao banco.
- Execução local: `python -m unittest discover -s scripts/cittatec/tests -v`.
- Workflow de CI: `.github/workflows/teste-cittatec.yml`.
- Os testes validam IDs, referências, datas, URLs, situações, presença e votos. Ainda não testam a API real, pois falta a resposta de autorização e o mapeamento final do OpenAPI.
- A execução GitHub Actions #8 passou em 15/12/2026 com os dez testes automatizados; isso comprova apenas a validação do contrato offline.
