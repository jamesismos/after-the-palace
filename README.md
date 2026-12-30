# After the Palace

Jogo ficcional de estratégia e paranoia. Um país inventado virou ditadura e você lidera a resistência. Dá para invadir o palácio na primeira noite, com 1% de chance. O jogo inteiro é fazer esse número subir sem morrer, sem ser achado e sem confiar na pessoa errada.

O projeto não retrata nem ensina ações reais contra pessoas, governos ou infraestrutura. Conflitos são abstraídos em sistemas narrativos e decisões de jogo, sem procedimentos reproduzíveis.

**Use, copie e faça o seu.** O código é aberto e permissivo (MIT): jogue, estude, modifique, traduza, crie sua própria versão ou use as regras como base para outro jogo. Se fizer algo com ele, contribuição de volta é bem-vinda, mas não é obrigação.

## Jogar

Abra o jogo em [after-the-palace.vercel.app](https://after-the-palace.vercel.app) (português) ou [after-the-palace.vercel.app/en.html](https://after-the-palace.vercel.app/en.html) (English). Sem instalação e sem conta. As partidas em português e inglês são salvas separadamente neste navegador, quando o navegador permite guardar dados.

## A fantasia central

- **Invasão sempre disponível:** o botão mostra a chance e de onde vem cada ponto dela.
- **Golpes com risco:** carro-forte, água, arsenal, sabotagem, atentado. Quem vai pode voltar ferido, ser preso ou morrer.
- **O Perdigueiro:** anda pelo mapa atrás das pistas que o grupo deixa e aprende os golpes repetidos.
- **O traidor:** sorteado a cada partida. Só deixa indícios, e inocentes também parecem suspeitos.
- **Sucessão:** se quem lidera cai, o vice assume e muda as regras do grupo. Se o vice for o traidor, acabou.

Visual: quadro de investigação noir, com mapa como quadro de evidências com legenda de pistas/esconderijo/Perdigueiro, relato da noite como dossiê em papel e fichas de suspeitos do grupo. Ver [docs/ENGLISH-NOIR.md](docs/ENGLISH-NOIR.md).

## Rodar na sua máquina

Não precisa instalar nada para jogar localmente. Clone o repositório e abra o arquivo no navegador:

```bash
git clone https://github.com/jamesismos/after-the-palace.git
cd after-the-palace
# abra index.html (português) ou en.html (English) no navegador
```

Se preferir servir por HTTP local:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

Para rodar os testes e a simulação de equilíbrio, precisa só do [Node.js](https://nodejs.org):

```bash
node --test testes/*.test.js   # regras, paridade PT/EN e estrutura do design
node testes/simulacao.js       # joga milhares de partidas e mostra o equilíbrio
```

## Código

- `regras.js`: todas as regras, sem tela. Roda no navegador e no Node.
- `game.js` / `game.en.js`: desenha a tela e escuta os cliques (PT/EN).
- `regras.en.js` / `en.html`: versão inglesa, com as mesmas regras numéricas.
- `styles.css`: design investigação noir compartilhado pelos dois idiomas.
- `fontes/`: fontes Barlow e Saira, com as licenças próprias delas na mesma pasta.
- `testes/`: testes automatizados e simulação de equilíbrio.
- `docs/`: [conceito do jogo](docs/CONCEITO_DO_JOGO.md), [roadmap](docs/ROADMAP.md) e [direção visual](docs/ENGLISH-NOIR.md).

## Contribuir

Contribuição é bem-vinda de qualquer tamanho: corrigir um texto, balancear um golpe, traduzir para outro idioma, melhorar o visual, propor um evento novo ou começar o DLC.

1. Faça um fork do repositório.
2. Crie uma branch para a sua mudança.
3. Faça a mudança e rode os testes: `node --test testes/*.test.js`.
4. Abra um pull request contando o que mudou e por quê.

Não sabe por onde começar? Abra uma issue com a ideia, o bug ou a dúvida. Ideia solta também vale: não precisa chegar com código pronto.

Dois cuidados para manter o jogo coerente:

- **Paridade PT/EN:** regra ou número que muda em `regras.js` muda igual em `regras.en.js` (os testes conferem isso).
- **Equilíbrio:** mudança de regra passa pela simulação (`node testes/simulacao.js`) antes de valer.

## Estado atual

Campanha principal jogável do começo ao fim em português e inglês, com design investigação noir.

DLC ainda não feito: você é o presidente, e uma nova resistência tenta derrubar você com as táticas que você usou para vencer. Quem quiser construir isso, o caminho está aberto.

## Licença

[MIT](LICENSE): use, copie, modifique e distribua, inclusive comercialmente, mantendo o aviso de copyright. As fontes em `fontes/` seguem as licenças próprias delas (SIL Open Font License), incluídas na mesma pasta.
