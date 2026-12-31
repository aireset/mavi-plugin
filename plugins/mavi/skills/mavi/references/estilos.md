# Como escolher o visual com o lojista

Ao iniciar ou reformular uma loja, pergunte “Você prefere uma loja tradicional, com visual clean e foco no catálogo, ou cinematográfica, com animação ao rolar a página? Quer que eu recomende uma opção para a sua marca?”

Use Belaqui e Biolara como referências de estilo clean e Panta Burguer e Água Viva como referências de montagem por rolagem quando o cliente conhecer esses exemplos. Explique o efeito sem depender de acesso a esses sites. Crie a identidade com o material da própria marca.

## Quando a pessoa pedir uma recomendação

Pergunte o que o visitante precisa fazer primeiro, qual é o produto principal e quais materiais existem. Recomende uma direção, justifique em uma frase, mostre um piloto e confirme antes de replicar. Se os materiais estiverem incompletos, mostre o que já funciona e indique as lacunas. Registre a escolha em `movimento` na ficha privada.

| Objetivo | Direção | O que mostrar no piloto |
|---|---|---|
| Recompra, catálogo amplo, cosméticos ou distribuição | Tradicional clean | Foto fiel, título curto, preço e variações próximos da compra, categoria e busca fáceis de encontrar |
| Apresentar uma coleção ou editorial | Tradicional editorial | Uma foto de uso ampla, chamada curta, seleção de produtos e detalhes de textura em seguida |
| Mostrar como um produto é feito | Cinematográfica | Uma cena curta na home e uma composição reversível na ficha, com legendas e acesso direto ao pedido |
| Dar destaque a um lançamento entre muitos itens | Híbrida | Só o lançamento com montagem, catálogo leve para os demais produtos |
| Explicar uso, movimento de líquidos ou processo contínuo | Vídeo por produto | Filme autorizado da sequência real, capa estática e controles. Para interação por rolagem, produza uma cena específica |
| Apresentar a empresa ou centralizar links | Institucional | História, serviços, portfólio, contato e chamadas relevantes em página ou página de links |

## Direção tradicional

Para uma loja nova, rode `node scripts/mavi.mjs iniciar PASTA_NOVA`. Customize a tipografia, a cor de ação e o espaçamento nas opções e nos estilos do tema. Use fundo claro, contraste legível, respiro e fotos consistentes. Escolha uma imagem de destaque, mostre categorias, benefícios comprovados e uma grade organizada. Preserve a embalagem inteira na ficha. Leve a mesma linguagem para pesquisa, categoria, produto, páginas institucionais e rodapé. Confira leitura, disponibilidade, telas pequenas e navegação por teclado. Evite ocupar a primeira tela com vários banners.

## Direção cinematográfica

Leia o [prompt cinematográfico](cinema.md). Confirme se a loja pode usar Tema por código e scripts do tema. O comando abaixo gera um exemplo local com quatro camadas ilustrativas. Rode a partir da pasta da habilidade em um diretório de trabalho com caminho novo.

```sh
node scripts/mavi.mjs iniciar-animado PASTA_NOVA assets/exemplo/cinema.json
```

Copie os cinco WebP de [caderno](../assets/exemplo/caderno/) para `PASTA_NOVA/tema/assets/` e execute `node scripts/mavi.mjs tema-local PASTA_NOVA/tema`. Essa conferência é estrutural. Para ver a interação, renderize o tema no ambiente autorizado da loja com os materiais dela. O exemplo é fictício e não deve ser enviado a clientes.

### Adaptação para a marca

1. Trabalhe em uma cópia do [mapa](../assets/exemplo/cinema.json). Confirme o ID e a origem HTTPS da loja, o SKU e o endereço canônico de cada produto. Para cada montagem, descreva de 2 a 16 camadas na ordem em que entram. Use nomes curtos de até 32 caracteres. A primeira montagem também aparece na home. As demais aparecem só no produto correspondente. Itens fora do mapa mantêm a galeria normal.
2. Gere o tema com o novo mapa. A saída lista as imagens necessárias. Prepare cada parte em uma tela quadrada transparente do mesmo tamanho, já na posição final. Por exemplo, a base fica no terço inferior de todas as composições. Não corte cada arquivo rente à peça. Coloque em `tema/assets/` os WebP `cena-SLUG-1.webp`, `cena-SLUG-2.webp` e assim por diante. Termine com `cena-SLUG-final.webp`, a foto aprovada do conjunto alinhado. Confira as transições e o contato entre peças.
3. Para misturar montagens e vídeos, em outros produtos use o campo `chave` do [mapa de vídeos](../assets/exemplo/cenas.json) no lugar de `camadas`. O gerador aceita até 60 produtos no mapa e até 20 chaves de vídeo, incluindo a inicial. O pacote precisa caber em 500 arquivos e 20 MiB. Priorize produtos se necessário. Não gere mídias pagas sem autorização.
4. Valide a prévia do lojista em celular e computador. Confira a queda e a volta de cada parte, a legenda, a foto final e o atalho de compra. Com movimento reduzido, tela de altura inferior a 460 px, imagem inválida ou script indisponível, a cena sai e o conteúdo normal fica disponível. Confira a compra nativa em todos os casos. As abas de produtos vizinhos e outros efeitos sob medida exigem adaptação ao catálogo.
5. Em loja existente, baixe o rascunho, preserve os dados de origem e adapte apenas os componentes aprovados do piloto em uma cópia. Confira manualmente os vínculos ao adaptar. Nunca substitua o tema em uso pelo exemplo. Siga [Tema e publicação](tema.md) antes de salvar ou publicar.
