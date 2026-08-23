# Water Level Monitor

Preciso construir uma página que meça as métricas de um sensor ultrassônico com microcontrolador esp32. Acredito que as informações vão ser passadas por wifi por uma chave API.
Preciso apenas de um site com uma página simples de login, uma tela com um CRUD para adicionar, listar, editar, remover sensores, passando a chave API dos mesmos. E uma tela principal com gráficos mostrando as métricas dos sensores. A princípio terá uma mensagem específica para cada cenário de métricas do sensor, ou seja, como é um sensor ultrassônico, eu medirei a quantidade/volume de água em determinado local, e pelos dados adquiridos vamos representar com uma lógica na página se está Sem Água, Levemente molhado, Molhado, Alagado. Acredito que faça sentido criar um arquivo ENUMS para isso.
Como vou querer analisar dados e utilizar gráficos, acredito que Python será a melhor escolha.
Outro ponto a se considerar: será preciso um CRUD de cadastro de usuário, apenas passando email e senha, sem muita complexidade, salvando o token JWT com hash sha-256 quando realizar o login. Tente manter um certo nível de segurança nas respostas das APIs, ou seja, sem retornar api_key, token, etc...
Um dos gráficos principais será um de tempo (hora do dia) (X) e pluviosidade em mm (Y).
Na construção do projeto, faça uma organização das pastas, ou seja, tente usar arquivo Module para cada feature, contendo: controller, schemas, service. Então pasta Auth, terá esses 3 arquivos, pasta Dashboard terá os 3 arquivos.
Para o "sensor primário", para captar as primeiras métricas para salvar no site, deixe uma variável SENSOR_API_KEY no .env.
Sobre a UI, quero que seja possível ter um botão de modo claro e escuro, quero que possua um botão (de 3 linhas que abre ou minimiza o menu lateral)

## Development

You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
