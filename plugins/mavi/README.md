# Mavi para lojistas

Veja a [instalação para Codex e Claude Code](https://github.com/aireset/mavi-plugin#instalação). Nas versões recentes do Claude Code, você também pode usar `/plugin install mavi --marketplace aireset/mavi-plugin`. Em uma nova conversa, chame `$mavi` no Codex ou `/mavi:mavi` no Claude Code.

> Confira se estou conectado à loja certa. Pergunte pelo logo, Instagram, informações da marca, catálogo, fotos e vídeos. Quero começar por um produto piloto.

O assistente deve confirmar a loja e aproveitar as respostas que você já forneceu. Se precisar, use a [ficha inicial](skills/mavi/assets/exemplo/ficha.json). Você pode trabalhar sem rede e deixar os materiais que ainda não tem para depois.

Para uma vitrine animada, abra o [prompt completo](skills/mavi/references/loja-animada.md), o [guia de movimento](skills/mavi/references/movimento.md) e o [controle de mídias por produto](skills/mavi/assets/exemplo/midias.csv). Para copiar o prompt no terminal, rode `node skills/mavi/scripts/mavi.mjs prompt`.

Use a [habilidade Mavi](skills/mavi/SKILL.md) para montar a vitrine de uma loja, comparar produtos por SKU, organizar as fotos e revisar um tema Liquid. Comece com os [dados fictícios](skills/mavi/assets/exemplo) e peça uma comparação local. O [modelo Origem](skills/mavi/assets/tema) contém cinco tipos de página e usa o carrinho e o checkout da plataforma.

Para executar os comandos na sua máquina, use Node.js 22.18 ou posterior. A partir desta pasta, rode `node skills/mavi/scripts/mavi.mjs ajuda`. O preparo local funciona sem cadastro. Para consultar ou alterar a sua loja, siga o [guia de conexão](skills/mavi/references/conexao.md). O acesso depende das permissões da sua conta.

Mantenha a chave fora do chat. Os comandos remotos enviam ao serviço da Mavi os campos da operação e podem retornar dados da sua loja ao assistente. Revise a empresa, o domínio e as diferenças antes de autorizar qualquer alteração. A configuração da loja pode permitir aplicação imediata. A publicação do tema requer uma confirmação separada.
