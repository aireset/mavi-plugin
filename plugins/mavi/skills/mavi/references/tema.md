# Vitrine e tema por código

Escolha o menor ajuste que atende ao pedido. Prefira o editor visual para conteúdo e cores quando bastar. Em [Temas da Mavi](https://mavi.grupomali.com.br/desenvolvedores/temas), confira o contrato atual. O recurso de tema por código precisa estar habilitado. Se houver SFTP de layout, use exclusivamente a pasta concedida ao tema. Não dependa de SFTP para o fluxo abaixo.

## Projetos

Os exemplos usam o terminal na pasta desta habilidade. Passe pastas de trabalho novas e privadas fora do repositório e da instalação do plugin. O diretório do projeto contém `origem.json` e uma subpasta `tema`. Não edite a origem, não misture projetos de lojas distintas e não coloque documentos, dados de cliente ou credenciais no tema.

- Loja nova sem pacote existente, use `node scripts/mavi.mjs iniciar /caminho/loja-v01`. A cópia de Origem inclui início, categoria, produto, página institucional e links. Preserve o cabeçalho, o rodapé, o carrinho e o checkout da plataforma. Ajuste identidade, menus, textos e dados no painel. O primeiro produto compõe a capa do modelo inicial. Para outra composição, altere a seção inicial e use apenas fotos e textos autorizados.
- Loja existente, confira `node scripts/mavi.mjs versoes 42` e baixe com `node scripts/mavi.mjs baixar 42 /caminho/loja-v02`. O rascunho tem prioridade. Se já houver edição pendente, preserve-a e combine como tratá-la antes de publicar. Não envie o pacote de outra empresa. Se reutilizar uma estrutura autorizada, procure resíduos de marca, dados, scripts, fontes, URLs e metadados da origem antes de validar.
- Teste a pasta com `node scripts/mavi.mjs tema-local /caminho/loja-v02/tema`. O teste local verifica estrutura, extensão, links simbólicos e limites básicos. Não substitui o validador da Mavi.

## Aparência

Mantenha a identidade da própria loja e reveja as páginas internas. Para vitrines de beleza, avalie uma capa ampla, cabeçalho leve, contraste durante a rolagem, menu móvel, busca e sacola acessíveis. Se o design pedir, use recorte quadrado com `object-fit: cover` nos cartões e `contain` para mostrar a embalagem inteira na ficha. Teste com e sem fotografia, nomes longos, variações, opções esgotadas e categorias pequenas.

O modelo usa `moldura: plataforma`, imagens otimizadas com `imagem_url` e ações de compra nativas. A ficha separa fotos 5 e 6 para o bloco de conteúdo. Adapte isso à fonte disponível. A Mavi já calcula preços, Pix e parcelas. Compare uma promoção ativa e uma agendada com a página nativa e o carrinho. Não prometa parcelas nem descontos fixos.

O arquivo de layout deve conter um único `main` com o bloco `conteudo`, mesmo quando a plataforma fornece a moldura. Não aninhe outro `main` nas seções. Restrinja o SCSS a classes da vitrine. Conteúdo essencial precisa aparecer sem animação e sem JavaScript. Se houver script, declare-o no manifesto, use arquivo permitido em assets e trate o evento `tema:pagina` sem somar ouvintes. Não confie em estilos inline, scripts no HTML ou atributos arbitrários. Use apenas componentes e atributos documentados.

## Rascunho e publicação

1. Confira loja, versão publicada e versão em edição. Faça a validação remota com `node scripts/mavi.mjs validar 42 /caminho/loja-v02`. Ela transmite o pacote ao validador da Mavi sem salvar a versão. Mostre as mudanças e remoções. Só envie material que possa ser visto pelo serviço.
2. Peça autorização para salvar o rascunho e criar um backup do anterior, se existir. Use `node scripts/mavi.mjs enviar 42 /caminho/loja-v02 CONFIRMACAO`. Se divergir, baixe para outra pasta e compare. Não force sobrescrita.
3. Em **Design → Tema por código → Ver como fica**, confirme visualmente o rascunho da loja certa. Não copie o código de prévia para registros ou conversas. O domínio central por si só não identifica uma vitrine. Produtos inativos podem não aparecer. Se for necessário liberar uma amostra, trate isso como mudança comercial.
4. Siga os testes do [roteiro](implantacao.md). Confira botões alinhados, busca e links, variações, galeria, quantidade, frete, gaveta e página de carrinho. Confira que a versão não afeta outra loja. Não crie um checkout paralelo.
5. Com `node scripts/mavi.mjs revisar 42 73`, identifique o rascunho conferido, o conteúdo e a versão anterior. A publicação pode incluir alterações de outras pessoas já contidas nele. Peça aprovação do conjunto e só então use `node scripts/mavi.mjs publicar 42 73 CONFIRMACAO` com a nova conferência.
6. Confirme a versão pela API, o site real sem parâmetro de prévia e as rotas afetadas no celular e no computador. Guarde versão anterior e backup. Para desfazer, confira o histórico no painel, obtenha autorização para restaurar a versão correta e verifique de novo. Restaurar um backup pode gerar um rascunho que ainda precisa ser publicado.
