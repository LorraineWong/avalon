<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>por <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md"><strong>Português</strong></a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">Adaptação não oficial de <em>The Resistance: Avalon</em> para navegador e <strong>5–10 jogadores</strong>. Cria uma sala privada, convida amigos e joga com identidades ocultas e dedução social. Grátis, sem anúncios, registo de jogador ou downloads.</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=pt">Jogar</a> · <a href="https://playavalonnow.com/how-to-play/pt/">Como jogar</a> · <a href="../README.md">Documentação</a> · <a href="https://playavalonnow.com/about/pt/">Sobre</a></p>
<p align="center"><sub>Projeto independente de fãs, sem autorização ou apoio dos autores ou editores originais. Apoia o jogo de tabuleiro oficial.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=pt"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Cartaz do Play Avalon Now: cinco jogadores com papéis ocultos e cartas de votação da equipa."></a></p>

## Funcionalidades

- Propostas de equipa, votações, cartas secretas de missão, assassinato e desforras.
- 17 tipos de personagem, configurações de papéis e módulos opcionais, incluindo a Dama do Lago e Excalibur.
- Layouts para telemóvel e computador, com temas claro e escuro.
- Papéis e ações cifrados, notas locais, religação e passagem explícita do anfitrião.
- Partida de treino de dois minutos, login opcional com Google para guardar o histórico e um perfil, e voltar ao seu lugar a partir de outro dispositivo.

## Joga com amigos

1. Introduz uma alcunha e cria uma sala.
2. Partilha a ligação, o código da sala ou o código QR.
3. Escolhe uma configuração de papéis e começa quando houver 5–10 jogadores.

Conversem à mesma mesa ou na vossa própria chamada de voz. Cada jogador precisa de um ecrã privado do navegador.

## Desenvolvimento local

Requer **Node.js 24** e **Python 3**. HTML, CSS e JavaScript sem framework nem instalação de pacotes para executar o site. O navegador anfitrião executa o jogo; o Firebase transmite o estado.

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

Usa a [pré-visualização offline](http://localhost:4173/dev/ui-preview.html?state=home&lang=pt) com jogadores simulados. A página inicial normal liga-se ao backend de produção do Firebase configurado.

Executa `node tests/run-all.mjs` para as verificações offline. Mais detalhes em [Desenvolvimento](../development/DEVELOPMENT.md) e [Arquitetura](../development/ARCHITECTURE.md).

`site/` contém o site; `scripts/` empacota-o; `tests/` e `dev/` fornecem verificações e pré-visualizações offline; `firebase/` contém as regras da base de dados.

## Idiomas e contribuições

A interface, os guias e o README estão disponíveis nos nove idiomas indicados acima. A documentação técnica detalhada está sobretudo em inglês e chinês simplificado.

São bem-vindos relatos reproduzíveis, PR com âmbito definido e melhorias de tradução. Inclui os passos de reprodução; para texto, indica o idioma e uma alternativa.

[Contribuir](../../CONTRIBUTING.md) · [Localização](../development/LOCALIZATION.md) · [Regras suportadas](../game/BIG_BOX_RULES.md) · [Índice de documentação](../README.md)

## Projeto e licenças

Código e documentação: [AGPL-3.0](../../LICENSE). As imagens [estão excluídas dessa licença](../../site/assets/LICENSE.md); consulta [NOTICE](../../NOTICE). Os direitos do jogo original e as licenças de terceiros são tratados separadamente.

O jogo de tabuleiro original The Resistance: Avalon foi criado por Don Eskridge e publicado pela Indie Boards & Cards. [Jogo de tabuleiro oficial](https://indieboardsandcards.com/our-games/the-resistance-avalon/).

O navegador anfitrião continua a ser de confiança, apesar da cifra. Consulta a [política de segurança](../../.github/SECURITY.md) para o modelo de ameaças e relatos privados.

Criado e mantido por Zerovora Studio para facilitar jogos entre amigos. O desenvolvimento usa sobretudo Claude Code e OpenAI Codex; as imagens foram geradas com GPT. Não são usadas ilustrações oficiais de cartas e o uso de IA não implica apoio dos seus fornecedores.

[Contacto](mailto:hello@playavalonnow.com) · [Sobre e apoio](https://playavalonnow.com/about/pt/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
