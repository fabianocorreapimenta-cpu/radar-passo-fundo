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
- Quando ativada na branch principal, a GitHub Actions consulta diariamente a composição e as reuniões plenárias oficiais.
- A coleta só atualiza os arquivos públicos se encontrar 21 titulares, cadastro coerente e uma lista recente de presentes válida em página oficial.
- Quando a Câmara não disponibiliza a lista ou a coleta falha, o processo é interrompido sem gravar arquivos. O site continua com a última versão aprovada.
- Horário programado: aproximadamente 03h15 (horário de Brasília).
- A automação não calcula faltas injustificadas nem percentuais individuais; publica apenas nomes explicitamente listados como presentes em uma reunião específica.


### Situação operacional verificada em 14/12/2026
- A prévia do Cloudflare Pages foi publicada com sucesso.
- Os testes executados no GitHub Actions receberam HTTP 403 tanto no domínio oficial com `www` quanto sem `www`.
- O leitor intermediário de contingência também informou que a Câmara bloqueou o acesso (403).
- A coleta terminou bloqueada e a etapa de gravação foi ignorada. Nenhum dado foi substituído.
- Por segurança, a PR segue em rascunho e a automação ainda não foi ativada em produção. Ela só deve ser promovida quando o ambiente conseguir ler as fontes oficiais e passar pela validação.
