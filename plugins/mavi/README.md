# Mavi para lojistas

Em versões recentes do Claude Code, instale com `/plugin install mavi --marketplace aireset/mavi-plugin`. No Codex, adicione `aireset/mavi-plugin` à lista de catálogos e instale `mavi@mavi-lojas`.

Use a [habilidade Mavi](skills/mavi/SKILL.md) para montar a vitrine de uma loja, comparar produtos por SKU, organizar as fotos e revisar um tema Liquid. Comece com os [dados fictícios](skills/mavi/assets/exemplo) e peça uma comparação local. O [modelo Origem](skills/mavi/assets/tema) contém cinco tipos de página e usa o carrinho e o checkout da plataforma.

Para executar os comandos na sua máquina, use Node.js 22.18 ou posterior. A partir desta pasta, rode `node skills/mavi/scripts/mavi.mjs ajuda`. O preparo local funciona sem cadastro. Para consultar ou alterar a sua loja, siga o [guia de conexão](skills/mavi/references/conexao.md). O acesso depende das permissões da sua conta.

Mantenha a chave fora do chat. Os comandos remotos enviam ao serviço da Mavi os campos da operação e podem retornar dados da sua loja ao assistente. Revise a empresa, o domínio e as diferenças antes de autorizar qualquer alteração. A configuração da loja pode permitir aplicação imediata. A publicação do tema requer uma confirmação separada.
