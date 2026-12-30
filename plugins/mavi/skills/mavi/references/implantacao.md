# Roteiro da loja

## Ficha inicial

Colete só os itens pertinentes ao trabalho solicitado. Dados de cadastro pessoais ou fiscais devem ser preenchidos pelo responsável direto no painel.

| Decisão | Informação de trabalho |
|---|---|
| Destino | Empresa selecionada, identificador da loja, domínio atual ou temporário, situação das vendas |
| Origem | Planilha, exportação ou catálogo autorizado, natureza das variações, unidade comercial e regra de preço |
| Marca | Identidade, logo, fotos de referência, cores, fontes e autorização para uso |
| Operação | Condições de pagamento exibidas, frete, retirada, regiões, prazos, contatos públicos e políticas |
| Publicação | Páginas, conteúdo, responsável pela validação, domínio pretendido e serviços de e-mail existentes |

Use pastas separadas por loja e versão. Guarde cópias locais dos arquivos a alterar e uma nota de continuidade sem credenciais. Retome por SKU ou versão, nunca recadastre a empresa para gerar uma prévia.

## Painel e configurações

Confira a empresa selecionada em cada mudança de contexto. Prefixe as rotas com o endereço central da Mavi. Se uma rota levar ao login, deixe a pessoa concluir a autenticação.

| Etapa | Onde conferir |
|---|---|
| Identificação e dados públicos autorizados | `/manager/empresa` |
| Pix, cartão, boleto, parcelas e valor mínimo | `/manager/config/precos` |
| Credenciais da loja e conexão real ou de teste | `/manager/pagamento` |
| CEP de origem, dimensões, frete e retirada | `/manager/envio` e `/manager/envio/simulador` |
| Envio de e-mail e SEO | `/manager/config/email` e `/manager/config/seo` |
| Navegação e páginas institucionais | `/manager/design/menus` e `/manager/design/paginas` |
| Domínio e prova de titularidade | `/manager/config/dominio` |

Respeite os módulos, as permissões e os limites que a conta realmente mostrar. Credencial preenchida não comprova funcionamento. Separe cobrança da plataforma, pagamentos dos compradores e publicação da vitrine. No domínio, use só os registros indicados para essa loja. Preserve site e e-mail existentes. Mudança de apontamento exige plano de reversão aprovado pelo titular. Origem do frete não determina o endereço que a empresa autorizou divulgar.

## Conferência para abertura

- Compare por SKU e variação preço vigente, unidade, estoque, foto, descrição, opções, peso e dimensões. Revise itens inativos e duplicados. Destaque o que depende de confirmação.
- Com autorização para testar a navegação, confira busca, seleção de uma variação, adicionar, alterar quantidade, subtotal, retirar item, cupom válido e inválido, cálculo em dois CEPs de regiões distintas e checkout até o limite anterior à criação de pedido. Use um carrinho de teste isolado.
- Teste as páginas em 320, 390, 768, 1440 e 2000 pixels, claro e escuro. Verifique teclado, zoom, foco, movimento reduzido, fotos, legibilidade, rolagem lateral e erros. Confira HTTPS, título, canonical, compartilhamento, dados estruturados e sitemap no domínio final. Não prometa indexação.
- Distinga rascunho do tema, link temporário da vitrine, domínio oficial e bloqueio de vendas. Uma prévia pode aceitar pedidos reais. Não confunda ausência de indexação com controle de acesso.
- Mostre o quadro de pendências e peça aprovação separada para ativação dos SKUs e abertura comercial. Não faça um pedido para comprovar pagamento.

## Continuidade

Registre loja e data, fontes verificadas, versões, diferenças por SKU, testes e limites, alterações aceitas, reversão e decisões pendentes. Preserve informações sensíveis no ambiente autorizado do lojista. Nunca inclua links de acesso temporários no relatório.
