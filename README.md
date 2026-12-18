# Writing Science Studio

Web app de treinamento em **escrita científica, storytelling e engenharia reversa textual (Macro, Meso e Microestrutura)** baseado em **Joshua Schimel (2012), *Writing Science: How to Write Papers That Get Cited and Proposals That Get Funded***, com avaliação integrada via **Google AI Studio (Gemini API)**.

## Módulos

- **Módulo A — Laboratório de Leitura & Classificação:** marque frases por cor (🟡 Tópico frasal, 🔵 Desenvolvimento, 🟢 Fechamento, 🟠 Alerta/Gordura), rotule a função de cada parágrafo (Mesoestrutura) e o arco narrativo (Macroestrutura: OCAR, Funil ou LD/LDR). Inclui textos curados (avaliáveis offline), geração de textos na sua área via Gemini e importação de qualquer trecho de artigo/PDF próprio.
- **Módulo B — Estúdio de Escrita em 5 Passos:** segue o fluxo criativo estruturado (*1. O que apresentar → 2. O que querem ouvir → 3. Macroestrutura → 4. Mesoestrutura → 5. Microestrutura & Redação*) em 6 modalidades (Parágrafo Cirúrgico, Resumo OCAR, Introdução em Funil, Discussão & Limitações, Síntese Executiva LD e Desafio de Condensing −30%), com avaliação cirúrgica pela rubrica de Schimel (2012).
- **Módulo C — Guia Schimel & Painel de Evolução:** cheat sheet operacional, protocolo de marcação em PDFs, histórico local de notas por camada e exportação em Markdown pronta para o modelo **Prática de Competência** no Notion.

## Como rodar localmente

```bash
npm install
npm run dev
```

## Como conectar sua chave do Google AI Studio (Gemini API)

1. Gere uma chave gratuita em [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. No app, clique em **Conectar API Gemini** no canto superior direito.
3. Cole sua chave, escolha o modelo (`gemini-2.5-flash` ou `gemini-2.5-pro`) e clique em **Testar Conexão**.
   *(A chave fica armazenada apenas no `localStorage` do seu navegador.)*

## Deploy (Vercel / GitHub Pages)

```bash
npm run build
```

A pasta `dist/` gerada é estática e pode ser publicada diretamente na **Vercel** (conectando este repositório) ou no **GitHub Pages**.
