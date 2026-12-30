# Catálogo, imagens e conteúdo

## Conciliação

Para Nuvemshop ou WooCommerce, prefira a prévia do importador em `/manager/importar-nuvemshop` ou `/manager/importar-woocommerce`. Reimportações podem substituir imagens. Compare o efeito sobre a galeria atual e guarde sua ordem e a capa antes de prosseguir. Trate pedidos e clientes como uma migração distinta.

Para outras origens, normalize os itens em uma lista JSON UTF-8 a partir dos arquivos que a pessoa autorizou. Use a estrutura de [itens fictícios](../assets/exemplo/itens.json). Nunca publique o exemplo. Confronte a nota com o pedido e a empresa correta. Separe custo, preço de venda, desconto, unidade fiscal, unidade comercial e quantidade por caixa. Preserve zeros à esquerda em SKUs e GTIN. Registre peso e dimensões da embalagem para envio. Cada variação conserva seus dados. Use `tipo` igual a `fisico` ou `digital`. Deixe a definição de serviço e produto digital para o painel apropriado.

1. Para comparar sem rede, rode `node scripts/mavi.mjs simular itens.json destino.json`. O destino é uma lista com SKUs atuais, IDs, preços em centavos, chaves externas e variações quando existirem. Para a loja conectada, rode `node scripts/mavi.mjs conferir 42 itens.json`. Substitua 42 pelo ID conferido.
2. Confira todos os itens sinalizados, inclusive referências externas. A simulação não converte a planilha, não atualiza produtos e não aprova preços. A correspondência pelo nome, imagem ou endereço nunca basta. Revise os produtos existentes mesmo quando o resultado for preservar. Verifique variações, exclusões antigas, impostos e condições de promoção no painel.
3. Mostre a comparação de SKU, nome, categoria, antes, depois, unidade, preço, estoque, embalagem, situação e pendências. Indique expressamente os dados desconhecidos. Resolva duplicidades. Preserve vínculos, mídia, URLs e informação histórica.
4. Veja os campos com `ferramentas`. Qualquer categoria ou marca nova deve existir antes do cadastro associado. Use `propor_taxonomia` apenas para criar. As operações de edição que fornecem categorias ou tags substituem a lista inteira. Confira o conjunto final, inclusive os vínculos mantidos.

## Piloto e lote

Cada operação recebe um objeto com os parâmetros da ferramenta, por exemplo

```json
{"sku":"EX-02","nome":"Bloco sem pauta","preco":24.9,"estoque":8,"peso_gramas":210,"comprimento_cm":22,"largura_cm":16,"altura_cm":3,"categorias":["Papelaria"]}
```

No inventário, `2490` em `precoCentavos` equivale a `24.90` em `preco` no MCP. Só converta uma vez. Para um piloto, salve o objeto aprovado num arquivo local fora do plugin e rode

```bash
node scripts/mavi.mjs preparar 42 propor_criacao_produto piloto.json
```

A preparação lê o destino sem disparar a proposta. Confira o resumo, o aviso da ferramenta e o efeito no cadastro. Só após autorização específica, use o valor de `confirmacao` retornado para aquela operação

```bash
node scripts/mavi.mjs aplicar 42 propor_criacao_produto piloto.json CONFIRMACAO
```

O valor de conferência é reproduzível e serve para detectar divergências. Não é uma assinatura do usuário nem um bloqueio transacional. Se a chave aplicar na hora, a chamada pode gravar imediatamente. Com a opção desligada, uma proposta retornada não é garantia de que haja uma fila no painel. Verifique o resultado e, caso necessário, realize a alteração aprovada no painel. Diferencie `aplicadas`, `naoAplicadas`, `publicadas` e `propostas`. Trate resultado parcial como pendência. Não marque como gravado sem reler.

Confira o piloto e os vínculos. Depois processe o lote aprovado em sequência, interrompendo no primeiro resultado incerto e anotando os SKUs confirmados. Na retomada compare a loja de novo. A deduplicação temporária não protege uma repetição tardia. Cadastros novos nascem inativos. Para ativar, use outra aprovação e uma lista explícita em `propor_ativacao_produtos`, por exemplo `{"acao":"ativar","skus":["EX-02"]}`. Produtos variáveis, kits e alterações não suportadas pela CLI ficam no painel.

## Enviar uma foto com segurança

Para arquivos já disponíveis na Mavi, reutilize o ID da biblioteca. Se a imagem for nova, confira o direito de uso, o produto, o enquadramento, as informações do rótulo e a ausência de dados privados e metadados de localização. Preparar a foto confere tamanho, assinatura do formato, SKU e destino. O envio posterior grava o arquivo original na biblioteca. A CLI aceita um JPG, PNG ou WebP local de até 5 MiB, sem links, por vez.

```sh
node scripts/mavi.mjs foto-preparar 42 EX-02 /fotos/frente.png
node scripts/mavi.mjs foto-enviar 42 EX-02 /fotos/frente.png CONFIRMACAO
```

Só rode o segundo comando depois de mostrar a foto, a loja, o SKU e o efeito e obter autorização. O envio usa o identificador calculado na preparação e um nome derivado do conteúdo. Ele exige uma conexão que já permita identificar a loja, ler o catálogo e enviar imagens à biblioteca. A permissão de envio é explícita (`produtos:imagens:escrever`). Não amplie permissões nem troque de chave por conta própria. Se a loja não oferecer essa combinação, faça o envio pelo painel autorizado e use o ID registrado ali.

Confira a imagem no painel. O retorno `camposParaProposta` contém o SKU e o ID para a etapa seguinte. Salve apenas esse objeto em um JSON privado e prepare `propor_imagem_produto` com o procedimento do piloto. O envio à biblioteca e o vínculo ao produto são operações distintas. Uma chave restrita a arquivos pode não ter acesso ao MCP. Nesse caso vincule no painel e releia. Não reenvie a imagem para tentar corrigir o vínculo.

Preserve os IDs anteriores e confira a nova posição, o texto alternativo, a capa e os vídeos. Não substitua toda a galeria para acrescentar uma imagem. Em falha de rede, confira o nome e o tamanho na biblioteca antes de agir. Para vídeos de tema e o controle de mídias por SKU, siga [Movimento](movimento.md).

## Fotos e textos

- Guarde referência, origem, direitos, dimensões, ID da mídia e ordem por SKU. Prefira acrescentar. Para um produto com quatro fotos, preserve essas quatro antes de propor outras duas. Reaproveite IDs da biblioteca da loja em `propor_imagem_produto`. A CLI restringe a galeria a texto alternativo ou reordenação, sem remoção. Releia com `ver_produto` antes e depois.
- Para imagens novas, obtenha foto real da embalagem, confirme marca e atributos, valide uma amostra e peça autorização com quantidade, conta e custo antes de gerar o lote. Não invente um rótulo. Identifique ilustrações. Uma sequência possível é capa, detalhe, uso, materiais, textura e contexto. Adapte à mercadoria. Separe peças para redes sociais. Respeite o formato e o tamanho aceitos no painel.
- Dê prioridade ao benefício demonstrável, indicação, composição confirmada, modo de uso, cuidados, conteúdo e dúvidas reais. Em cosméticos, use as informações aprovadas pelo fabricante. Não prescreva, invente avaliações ou atribua uma propriedade sem suporte. Sinalize divergências.
- Prepare os textos para revisão. Use HTML simples. Escreva perguntas em `h4` e respostas em `p`. Campos expansíveis, estilos e scripts podem ser removidos. Guarde a descrição antiga, teste uma ficha com `propor_edicao_produto` e compare a página no navegador. Para recuperar um texto, proponha a versão guardada e valide novamente.
