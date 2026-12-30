# After the Palace

> [!IMPORTANT]
> **Referência de Desenvolvimento**: Este projeto segue as diretrizes, padrões de segurança, UX e governança definidos em [JAMESYSTEM Development Standards](https://jamesystem-development-standards.vercel.app/).

Jogo ficcional de estratégia e paranoia. Um país inventado virou ditadura e você lidera a resistência. Dá para invadir o palácio na primeira noite, com 1% de chance. O jogo inteiro é fazer esse número subir sem morrer, sem ser achado e sem confiar na pessoa errada.

O projeto não retrata nem ensina ações reais contra pessoas, governos ou infraestrutura. Conflitos são abstraídos em sistemas narrativos e decisões de jogo, sem procedimentos reproduzíveis.

## A fantasia central

- **Invasão sempre disponível:** o botão mostra a chance e de onde vem cada ponto dela.
- **Golpes com risco:** carro-forte, água, arsenal, sabotagem, atentado. Quem vai pode voltar ferido, ser preso ou morrer.
- **O Perdigueiro:** anda pelo mapa atrás das pistas que o grupo deixa e aprende os golpes repetidos.
- **O traidor:** sorteado a cada partida. Só deixa indícios, e inocentes também parecem suspeitos.
- **Sucessão:** se quem lidera cai, o vice assume e muda as regras do grupo. Se o vice for o traidor, acabou.

## DLC (ainda não feito)

Você é o presidente. Uma nova resistência tenta derrubar você, com as táticas que você usou para vencer.

## Jogar

Abra o protótipo em [after-the-palace.vercel.app](https://after-the-palace.vercel.app) (português) ou [after-the-palace.vercel.app/en.html](https://after-the-palace.vercel.app/en.html) (English). Sem instalação e sem dependências. As partidas em português e inglês são salvas separadamente neste navegador.

Visual: quadro de investigação noir — mapa como quadro de evidências com legenda de pistas/esconderijo/Perdigueiro, relato da noite como dossiê em papel e fichas de suspeitos do grupo. Ver [docs/ENGLISH-NOIR.md](docs/ENGLISH-NOIR.md).

## Código

- `regras.js`: todas as regras, sem tela. Roda no navegador e no Node.
- `game.js` / `game.en.js`: desenha a tela e escuta os cliques (PT/EN).
- `regras.en.js` / `en.html`: versão inglesa, com as mesmas regras numéricas.
- `styles.css`: design investigação noir compartilhado pelos dois idiomas.
- `testes/`: `node --test testes/*.test.js` valida regras, paridade PT/EN e estrutura do design; `node testes/simulacao.js` joga milhares de partidas e mostra o equilíbrio.

## Estado atual

Campanha principal jogável do começo ao fim em português e inglês, com design investigação noir. O DLC ainda não começou.

Veja [o conceito](docs/CONCEITO_DO_JOGO.md) e [o roadmap](docs/ROADMAP.md).
