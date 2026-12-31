# esTooLdos

Acompanhador pessoal de estudos com registros de horas, questões e flashcards. A interface usa HTML, CSS e JavaScript puro, sem dependências externas.

## Executar

Abra `index.html` no navegador. Para usar um servidor local, execute `python -m http.server 8000` na pasta do projeto e acesse `http://localhost:8000`.

## Recursos

- Resumos diários, semanais e mensais.
- Mapas de intensidade com cor, limite, iniciais e período personalizáveis.
- Clique em um dia para consultar, adicionar, editar ou excluir seus registros. Nos mapas, use as setas do teclado para navegar entre os dias.
- Gráficos com valores reais, seleção de período e detalhes dos pontos.
- Lista paginada de registros e tema claro ou escuro com cores personalizadas.
- Armazenamento local no navegador e backup em `.txt`.

Os limites diários são 24 horas, 10.000 questões e 10.000 flashcards. Em telas estreitas, os mapas podem ser deslizados horizontalmente.

## Importação e exportação

**Exportar .txt** salva registros e preferências em um backup. A importação de um backup adiciona seus registros aos existentes e restaura as preferências. Importar o mesmo arquivo novamente pode criar duplicatas.

Também são aceitos arquivos de texto separados por ponto e vírgula. Um exemplo está em [examples/dados-teste.txt](examples/dados-teste.txt).

```text
data;horas;questoes;flashcards
2026-12-30;1.5;20;30
```

Os dados pertencem ao navegador e ao endereço usados para abrir o site. Exporte um backup antes de limpar os dados do navegador ou mudar de endereço.

## Testes

Com Node.js instalado, execute `npm test` ou `node tests/test.cjs`. Os testes simulam o ambiente do navegador e cobrem registros, limites, paginação, preferências, importação e exclusão.

## Estrutura

- `index.html` — página principal.
- `assets/css/` — estilos e layout responsivo.
- `assets/js/` — interface, mapas, gráficos, registros e preferências.
- `tests/` — testes automatizados.
- `examples/` — arquivo de importação de exemplo.
- `docs/` — esboço e referências visuais usados no projeto.

O site é estático e pode ser publicado a partir da raiz do repositório.
