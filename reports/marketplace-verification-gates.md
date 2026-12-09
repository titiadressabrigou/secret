# Marketplace Verification Gates

Generated at: 2026-12-09T02:06:15.215Z
Branch: main
Commit: bc6f420

| Command | Exit code | Duration | Result |
| --- | ---: | ---: | --- |
| `npm run db:generate` | 0 | 2s | PASS |
| `npm run typecheck` | 0 | 4s | PASS |
| `npm run lint:check` | 0 | 10s | PASS |
| `npm run build` | 0 | 130s | PASS |
| `npm run validate:industrial-ui` | 0 | 0s | PASS |
| `npm run validate:auth` | 0 | 0s | PASS |
| `npm run validate:db-storage` | 0 | 0s | PASS |
| `npm run validate:private-routes` | 0 | 0s | PASS |
| `npm run validate:public-regressions` | 0 | 2s | PASS |
| `npm run security:audit` | 0 | 1s | PASS |
| `npm audit --audit-level=low` | 1 | 34s | FAIL |

## Evidence tails

### npm run db:generate

Exit code: 0

```text
> mdh-3d-store@2.0.0 db:generate
> node scripts/db-generate.mjs

Prisma schema loaded from prisma\schema.prisma

✔ Generated Prisma Client (v6.19.3) to .\node_modules\@prisma\client in 462ms

Start by importing your Prisma Client (See: https://pris.ly/d/importing-client)

Tip: Interested in query caching in just a few lines of code? Try Accelerate today! https://pris.ly/tip-3-accelerate
```

### npm run typecheck

Exit code: 0

```text
> mdh-3d-store@2.0.0 typecheck
> node scripts/typecheck.mjs
```

### npm run lint:check

Exit code: 0

```text
> mdh-3d-store@2.0.0 lint:check
> node scripts/lint.mjs
```

### npm run build

Exit code: 0

```text
├ ƒ /checkout/falha                                       735 B         120 kB
├ ƒ /checkout/pendente                                    735 B         120 kB
├ ○ /checkout/success                                     530 B         103 kB
├ ƒ /checkout/sucesso                                     735 B         120 kB
├ ○ /colecionaveis-geek-3d                                764 B         200 kB
├ ○ /como-funciona                                        129 B         109 kB
├ ○ /compra-protegida                                   5.13 kB         111 kB
├ ○ /comprar-na-mdh3d                                     206 B         106 kB
├ ○ /conta                                                183 B         145 kB
├ ƒ /conta/pedidos/[id]                                 7.75 kB         121 kB
├ ○ /contato                                            2.74 kB         105 kB
├ ○ /decoracao-3d-para-casa                               764 B         200 kB
├ ○ /devolucoes                                         6.86 kB         113 kB
├ ○ /divulgacao                                         1.39 kB         107 kB
├ ○ /entregas                                           2.62 kB         115 kB
├ ƒ /falha                                                735 B         120 kB
├ ○ /faq                                                2.99 kB         109 kB
├ ○ /favoritos                                          2.16 kB         108 kB
├ ○ /feeds/google-shopping.csv                            530 B         103 kB          5m      1y
├ ○ /feeds/google-shopping.xml                            530 B         103 kB          5m      1y
├ ○ /feeds/meta-catalog.csv                               530 B         103 kB          5m      1y
├ ○ /feeds/products.json                                  530 B         103 kB          5m      1y
├ ○ /feeds/produtos.json                                  530 B         103 kB          5m      1y
├ ○ /feeds/tiktok-catalog.csv                             530 B         103 kB          5m      1y
├ ○ /guia-primeira-impressao-3d                           129 B         109 kB
├ ○ /imagem-para-impressao-3d                           6.85 kB         113 kB
├ ○ /indicacao                                            206 B         106 kB
├ ○ /jogue                                              21.4 kB         124 kB
├ ○ /login                                                170 B         115 kB
├ ○ /loja                                                 530 B         103 kB
├ ƒ /loja/[categoria]/[slug]                              530 B         103 kB
├ ○ /manifest.webmanifest                                 530 B         103 kB
├ ○ /merchant/products.xml                                530 B         103 kB          1h      1y
├ ƒ /meta/catalog.csv                                     530 B         103 kB
├ ○ /ofertas                                              206 B         106 kB
├ ○ /orcamento-personalizado                              133 B         118 kB
├ ○ /organizadores                                       2.8 kB         114 kB
├ ○ /peca-sob-medida                                     2.8 kB         114 kB
├ ○ /pedidos                                              189 B         145 kB
├ ƒ /pedidos/[id]                                         530 B         103 kB
├ ƒ /pendente                                             735 B         120 kB
├ ○ /perfil                                               189 B         145 kB
├ ○ /politica-de-envio                                    206 B         106 kB
├ ○ /politica-de-privacidade                              530 B         103 kB
├ ○ /politica-de-troca                                    206 B         106 kB
├ ○ /prazo-de-producao                                    206 B         106 kB
├ ○ /presentes-3d                                         764 B         200 kB
├ ○ /presentes-ate-50                                    2.8 kB         114 kB
├ ○ /preview/neoglass-2026                              9.05 kB         120 kB          5m      1y
├ ƒ /product/[id]                                         530 B         103 kB
├ ƒ /produto/[slug]                                       530 B         103 kB
├ ○ /rastrear                                           6.09 kB         112 kB
├ ○ /recuperar-senha                                    2.42 kB         108 kB
├ ƒ /recuperar-senha/confirmar                            530 B         103 kB
├ ○ /recuperar-senha/whatsapp                            4.4 kB         110 kB
├ ○ /robots.txt                                           530 B         103 kB
├ ƒ /seller                                               206 B         106 kB
├ ○ /setup-e-organizacao-3d                               764 B         200 kB
├ ○ /setup-gamer                                         2.8 kB         114 kB
├ ○ /sitemap-products.xml                                 530 B         103 kB          5m      1y
├ ○ /sitemap.xml                                          530 B         103 kB
├ ○ /sob-medida                                           133 B         118 kB
├ ○ /sobre                                                184 B         111 kB
├ ƒ /sucesso                                            1.08 kB         122 kB
├ ○ /termos                                               530 B         103 kB
├ ○ /termos-de-compra                                     206 B         106 kB
└ ○ /trocas-e-devolucoes                                  530 B         103 kB
+ First Load JS shared by all                            103 kB
  ├ chunks/1255-623a1bc706ecd6cc.js                     46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js                 54.2 kB
  └ other shared chunks (total)                         2.27 kB


ƒ Middleware                                              64 kB

○  (Static)   prerendered as static content
●  (SSG)      prerendered as static HTML (uses generateStaticParams)
ƒ  (Dynamic)  server-rendered on demand
```

### npm run validate:industrial-ui

Exit code: 0

```text
> mdh-3d-store@2.0.0 validate:industrial-ui
> node scripts/validate-industrial-ui.mjs

OK: fundacao visual industrial validada.
```

### npm run validate:auth

Exit code: 0

```text
> mdh-3d-store@2.0.0 validate:auth
> node scripts/validate-auth-flow.mjs

OK: fluxo de auth validado.
```

### npm run validate:db-storage

Exit code: 0

```text
> mdh-3d-store@2.0.0 validate:db-storage
> node scripts/validate-db-storage.mjs

OK: DB/storage validado.
```

### npm run validate:private-routes

Exit code: 0

```text
> mdh-3d-store@2.0.0 validate:private-routes
> node scripts/validate-private-routes.mjs

OK: rotas privadas validadas.
```

### npm run validate:public-regressions

Exit code: 0

```text
> mdh-3d-store@2.0.0 validate:public-regressions
> node scripts/validate-public-regressions.mjs

OK: regressões públicas validadas (538 produtos públicos ativos, 11 jogos).
```

### npm run security:audit

Exit code: 0

```text
> mdh-3d-store@2.0.0 security:audit
> node scripts/security/audit-security.mjs

OK: auditoria de seguranca sem achados criticos.
```

### npm audit --audit-level=low

Exit code: 1

```text
node_modules/next

nodemailer  <=10.1.3
Severity: high
Nodemailer: Process-global DNS cache reuses TLS `servername` across transports, enabling cross-tenant SMTP credential disclosure - https://github.com/advisories/GHSA-6vj9-mwq6-2f5v
Nodemailer: Nested structured recipient arrays bypass the parser depth limit and cause stack exhaustion DoS - https://github.com/advisories/GHSA-8vvx-rff5-p5rq
Nodemailer: Quoted local-part can produce malformed envelope recipient through RFC 5322 comment parsing - https://github.com/advisories/GHSA-g57g-f23g-4646
Nodemailer: Quadratic backtracking in the addressparser free-text fallback allows remote denial of service - https://github.com/advisories/GHSA-v53p-9fqp-m79j
Nodemailer addressparser: O(n^2) on comment-joined addresses enables a remote DoS (reachable via mailparser) - https://github.com/advisories/GHSA-prgh-xp8r-p3m5
Nodemailer: Quadratic (O(n^2)) DKIM header unfolding lets a large folded header cause remote denial of service during signing - https://github.com/advisories/GHSA-39m8-27wv-hr27
Nodemailer: A nested comment ends early in addressparser, releasing the rest of the comment as a recipient - https://github.com/advisories/GHSA-8c8m-p3m8-cjg8
Nodemailer: A ";" inside a quoted string or comment ends an address group early in addressparser, turning display text into a recipient - https://github.com/advisories/GHSA-m943-m63m-w62w
Nodemailer: A ">" inside a quoted local part ends an angle-addr early in addressparser, delivering to a domain the header does not name - https://github.com/advisories/GHSA-85x2-q946-cp5h
Nodemailer: Quadratic backtracking in SMTP AUTH mechanism detection regexes allows pre-auth remote denial of service - https://github.com/advisories/GHSA-4ffr-jq9g-5ffx
Nodemailer: RFC 5322 comment inside an angle-bracket address is never stripped - https://github.com/advisories/GHSA-g73g-hqqh-jr95
Nodemailer: Quadratic (O(n^2)) SMTP client reply parsing lets a malicious server or MITM cause a pre-auth remote denial of service - https://github.com/advisories/GHSA-4g23-2xm8-66gc
fix available via `npm audit fix --force`
Will install nodemailer@10.6.5, which is a breaking change
node_modules/nodemailer

postcss-selector-parser  <6.1.5
Severity: moderate
PostCSS: Quadratic complexity in flat selector parsing allows CPU exhaustion - https://github.com/advisories/GHSA-rj75-hqrm-r3gf
fix available via `npm audit fix --force`
Will install @tailwindcss/typography@0.5.4, which is a breaking change
node_modules/@tailwindcss/typography/node_modules/postcss-selector-parser
node_modules/postcss-selector-parser
  @tailwindcss/typography  <=0.0.0-insiders.fda8ce5 || >=0.5.5
  Depends on vulnerable versions of postcss-selector-parser
  node_modules/@tailwindcss/typography

sharp  <0.35.5
Severity: high
sharp : Vulnerability in librsvg dependency CVE-2026-96889 - https://github.com/advisories/GHSA-wq5f-xc86-pv6w
fix available via `npm audit fix --force`
Will install next@15.5.29, which is outside the stated dependency range
node_modules/sharp

source-map-js  1.0.0 - 1.2.1
Severity: high
source-map-js allows event-loop denial of service through indexed source-map section offsets - https://github.com/advisories/GHSA-68fv-2mgg-jv7q
fix available via `npm audit fix`
node_modules/source-map-js

undici  <=6.29.0
Severity: high
undici vulnerable to Denial of Service via unhandled error in WebSocket permessage-deflate decompression - https://github.com/advisories/GHSA-3wwx-pv8p-q78v
undici vulnerable to downstream response splitting via retry interceptor - https://github.com/advisories/GHSA-r53p-7pc4-xj5r
undici vulnerable to Denial of Service via unrequested WebSocket subprotocol - https://github.com/advisories/GHSA-rfgv-xxqx-mfg5
undici vulnerable to Denial of Service via unbounded memory in the EventSource parser - https://github.com/advisories/GHSA-4qv8-2p9j-2685
undici vulnerable to Denial of Service via unhandled error on excessive content-encodings - https://github.com/advisories/GHSA-xjj6-f33q-929c
undici vulnerable to TLS certificate validation bypass via dropped tls options in Agent - https://github.com/advisories/GHSA-2m5v-pch6-74hx
undici vulnerable to Denial of Service via TLS 1.2 certificate-changing renegotiation - https://github.com/advisories/GHSA-qrxm-fqhp-jwvm
undici WebSocket client vulnerable to Denial of Service via unbounded automatic PONG buffering - https://github.com/advisories/GHSA-9fm3-97px-rjf6
fix available via `npm audit fix`
node_modules/undici

ws  7.0.0 - 7.5.13 || 8.0.0 - 8.22.2
Severity: high
ws: Memory exhaustion DoS via unbounded automatic pong responses - https://github.com/advisories/GHSA-37g9-w4hg-h9qr
ws: Memory exhaustion DoS via unbounded automatic pong responses - https://github.com/advisories/GHSA-37g9-w4hg-h9qr
fix available via `npm audit fix`
node_modules/webpack-bundle-analyzer/node_modules/ws
node_modules/ws

zod  <4.6.6
Severity: high
Zod can exhaust memory while validating oversized constrained collections - https://github.com/advisories/GHSA-mrhx-c7xc-m3w5
fix available via `npm audit fix --force`
Will install zod@4.6.7, which is a breaking change
node_modules/zod

33 vulnerabilities (1 low, 12 moderate, 17 high, 3 critical)

To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force
```
