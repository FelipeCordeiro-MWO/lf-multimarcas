# LF Multimarcas

Hero + loja (roupas e acessórios) em uma página só: HTML/CSS/JS puro, sem framework.

## Rodar

```
npm install
npm run dev      # servidor de desenvolvimento (Vite) em http://localhost:5173
npm run build    # gera dist/
npm start        # servidor Node simples em http://localhost:3000
```

O `index.html` da raiz é **gerado** a partir de `src/template.html` (fontes, logo e textura embutidos em base64).
Depois de editar `src/template.html`, rode:

```
npm run bundle
```

## O que configurar (em `src/template.html`, linha `const STORE = {…}`)

- `whatsapp`: número com país + DDD, só dígitos (ex.: `5511999998888`). Usado no botão flutuante e no "Finalizar pelo WhatsApp" do carrinho.
- `googleClientId`: ID de cliente OAuth (tipo Web) do Google Cloud para o login com Google. O endereço do site precisa estar autorizado lá.

## Produtos

Lista `PRODUCTS` no mesmo arquivo (nome, categoria, preço, e `img` opcional com a URL da foto). Os valores atuais são de exemplo.

## Fotos

`src/model.webp` é a foto do modelo (fundo transparente); `src/logo.webp` é a logo LF Multimarcas.
