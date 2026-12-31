# Vitrine animada, vídeo e galeria

Para montagem por rolagem com imagens transparentes, consulte o [guia de estilos](estilos.md) e o [roteiro cinematográfico](cinema.md). A variante com camadas usa um script local declarado no tema.

O [prompt completo](loja-animada.md) orienta a conversa com o lojista. Use este guia ao executar o trabalho. O tema animado já tem movimento de entrada na capa e no título do produto, resposta ao foco e ao ponteiro nos cartões e navegação suave na galeria. A montagem de cada produto depende de fotos, vídeo ou animação específicos daquele SKU.

## Escolha a experiência pelo produto

| Tipo de loja | Material que falta confirmar | Piloto de movimento |
|---|---|---|
| Beleza e autocuidado | Embalagem, rótulo, volume, aplicador, textura e instrução de uso | Abrir com a embalagem real. Mostrar o gesto de usar, a textura na luz e o conjunto final. Não prometer efeito clínico |
| Alimentos e bebidas | Receita autorizada, ordem, quantidades, gelo, complementos e recipiente reais | Mostrar a entrada de cada ingrediente, impacto, mistura e repouso. Respeitar a forma e a cor reais do gelo, a transparência e a viscosidade de cada líquido |
| Papelaria e objetos | Dimensões, material, cores, unidades por caixa e conteúdo do kit | Mostrar escala, abertura, mecanismo e uso. Uma peça de cada vez. Conservar as partes e a contagem até o quadro final |

Para uma marca diferente, descreva o que muda fisicamente e qual informação o movimento revela. Evite usar o mesmo filme em todos os produtos. Se a única referência for uma foto, ofereça uma galeria estática bem feita enquanto confirma o roteiro.

## Ficha de mídia e aprovação

Mantenha uma linha por SKU e arquivo em uma pasta privada do projeto. Use o [modelo de controle](../assets/exemplo/midias.csv). Separe as etapas de coleta, geração, envio, vínculo, ativação e publicação. Para cada cena, marque o instante de entrada, a ação, o estado final e o que precisa ser verificado. Guarde uma versão anterior e uma cópia da referência sem alterações. Um vídeo de campanha da página inicial tem o próprio registro.

**Prompt para produzir o piloto**

> Use as referências aprovadas deste SKU. Preserve embalagem, tipografia, escala, cor, forma e quantidade. Mostre a sequência confirmada pelo responsável, com luz, câmera, sombra e fundo coerentes entre os planos. Cada material precisa manter a consistência que tem no uso real. Evite etiquetas novas, mãos duplicadas, reflexos com outra cor, elementos flutuando e mudanças de produto entre quadros. Comece e termine com uma composição que funcione como foto. Entregue capa estática, vídeo curto e quadro de conferência por etapa. Deixe a área de texto e ação livre. Não inclua áudio sem autorização e direitos de uso.

Antes de usar IA, confirme a referência, direitos, ferramenta, custo e quantidade. Mostre a amostra em tamanho real e no celular. Confira também transparências, detalhes finos, bordas de máscaras, escala, contraste e reflexos. Corrija a amostra antes do lote. Marque ilustrações como tais. Se o preparo estiver incerto, não invente passos.

## Cadastre na ordem certa

1. Identifique a loja, concilie o SKU e confira o endereço real do produto. Preserve a URL existente. Veja [catálogo e fotos](catalogo.md). Suba a imagem, confira-a na biblioteca, proponha o vínculo, releia a ficha e confirme na prévia. Para produto variável, faça a associação correta no painel.
2. Use a biblioteca de arquivos da loja para a capa e o vídeo. Para uma cena de tema, acesse **Design → Vídeos do tema** em [Vídeos](https://mavi.grupomali.com.br/manager/design/videos). Confirme de novo a empresa, selecione vídeo e capa, escreva a legenda descritiva, defina uma chave e confira se a mídia está ativa. Faça isso no painel autorizado, inclusive quando o ambiente permitir operar o navegador. Não descreva o mapa local como upload.
3. A versão de referência indica até 20 vídeos de tema por loja, 30 MB e 30 segundos por vídeo, até três componentes por página renderizada. Confira o painel da versão em uso e o que já ocupa o limite. O modelo reserva um destaque na página inicial e no máximo um vídeo por produto. Uma loja com mais produtos pode priorizar os destaques e usar galerias ou Stories disponíveis para os demais. Registre quais estão cobertos.
4. Use uma chave por vídeo, com 1 a 40 caracteres entre letras minúsculas, dígitos e hífens. O componente usa uma chave literal, por exemplo `{% componente 'video' 'costura-do-caderno' %}`. Verifique se a chave aponta para o material certo. Se ela não existir ou estiver desativada, a Mavi pode exibir apenas o restante da página. Proteja o conteúdo essencial com foto e texto fora do componente.
5. Um vídeo de galeria, um Story e um vídeo de tema têm cadastros distintos. Não cole HTML de incorporação, arquivos MP4 ou tags de vídeo em `assets/` do tema. Não solicite acesso ao servidor. Não ative scripts ou serviços externos para contornar uma limitação.

## Gere o tema local

Use uma pasta nova fora do plugin. Os exemplos partem da pasta da habilidade. O primeiro cria a vitrine com movimento em CSS. O segundo inclui as chaves do [mapa fictício](../assets/exemplo/cenas.json) e serve para ensaio offline.

```sh
node scripts/mavi.mjs iniciar-animado /projetos/loja-movimento
node scripts/mavi.mjs iniciar-animado /projetos/ensaio-com-video assets/exemplo/cenas.json
node scripts/mavi.mjs tema-local /projetos/ensaio-com-video/tema
```

Na implantação real, use o ID e a origem HTTPS retornados por `identidade`. Preencha `inicio` com a chave de campanha ou omita o campo. Em `produtos`, associe `sku`, `slug` e `chave`. Para campanha sem produto, use uma lista vazia. A geração local não consulta a rede.

Na validação remota de um tema novo, a CLI confere o mapa salvo em `origem.json`, os trechos de vídeo gerados, a identificação da loja e os produtos do catálogo antes de transmitir o tema. Preserve a formatação dos trechos gerados. Se o endereço de um produto ou a chave mudar, atualize o mapa, gere outro ensaio e compare os blocos antes de incorporá-los. Confira visualmente a mídia escolhida e sua reprodução no destino.

**Loja existente.** Baixe a versão para uma pasta nova, compare o estilo e as seções com o ensaio e incorpore apenas os trechos aprovados. Preserve a origem da pasta baixada, o rascunho anterior, os componentes nativos, URLs e SEO. Não substitua o tema inteiro para acrescentar movimento. Em uma adaptação manual, valide os vínculos de SKU, slug e chave no painel. O mapa verificado na criação não acompanha uma exportação posterior do tema.

## Teste o que a pessoa realmente vê

Confira o formato e o codec no navegador de destino. Aceitar o arquivo MP4 ou WebM no painel não garante reprodução. Nos ensaios locais com mídias sintéticas, o Chromium reproduziu os dois arquivos e o WebKit no Linux só decodificou o WebM. Se algum dispositivo não reproduzir o vídeo, preserve a foto, ajuste a codificação e teste de novo no aparelho-alvo.

- Confira a abertura pelo cartão, busca e URL direta. Mantenha links de verdade. O destino deve carregar sem esperar a conclusão do efeito. Verifique voltar e avançar, nova aba, histórico, foco visível e ausência de atividade duplicada após navegar. Se o projeto já usa JavaScript de tema, siga `tema:pagina` e remova observadores e ouvintes antigos. Sem camadas, a variante animada usa apenas CSS.
- Teste o acionamento por ponteiro e em aparelho de toque. O componente nativo depende da visibilidade. Confira que o vídeo está tocando pelo avanço dos quadros, sem depender só da capa. Verifique que pausa ao sair de vista. Com movimento reduzido, confira a capa e o conteúdo sem animação. Teste também a falha de carregamento e um produto sem vídeo.
- Compare o corte da capa no celular e no computador. Confira galeria com uma, várias ou nenhuma foto, setas fora da arte, cor do texto durante a rolagem e altura dos controles. Preserve o botão de compra e o preço acima de blocos longos. Confira a compra com variações depois de escolher uma opção.
- Releia a versão publicada e teste o endereço público em sessão limpa. Verifique se as mídias servidas são as aprovadas e se as capas permanecem após nova sincronização. Informe separadamente o que foi recriado, o que foi reaproveitado e o que ainda precisa de material.
