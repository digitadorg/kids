# Técnica visual e de som do Day 23 — medida quadro a quadro (02/12/2026)
Ferramenta: `python -I ferramentas/medir_quadros.py <video> <pasta>` (todos os quadros, fps nativo 30).
Medidos: ep3 (DfK357), ep4 (DfMZj), ep6 (DfSLts), ep8 (Dfj9d) = 12.346 quadros. Pastas em `TITI-AI/referencias/*/medida/`.

## Números (referência x nossos)
| medida | Day 23 (ep3/4/6) | piloto | código v1 | Codex v2 |
|---|---|---|---|---|
| plano médio | 2,2–4,1 s | 2,5 s | 3,7 s | 3,7 s |
| planos com câmera mexendo | 61–100% | 67% | 75% | 71% |
| câmera andando de lado (pan) | 14–55% | 22% | 7% | 4% |
| afastando (zoom-out) | 18–45% | 17% | 4% | 7% |
| tremor de mão | 14–64% | 56% | 18% | 21% |
| quadros com algo se mexendo na cena | 39–56% | 40% | 28% | 27% |
| saturação (cor) | 76–80 | 144 | 106 | 150 |
| luz média | 76–104 | 84 | 108 | 110 |
| sons/batidas a cada 10 s | 8–9,5 | 7,9 | 6,7 | 6,7 |
| trechos quase em silêncio | 8–12% | 14% | 22% | 22% |

## O que eles fazem (e nós não fazíamos)
1. **Mundo 3D de verdade** (low-poly) com personagens 2D chapados dentro dele. A câmera GIRA, ANDA e DESCE pelo cenário com perspectiva real (pan de 70–150% num plano). Zoom numa foto plana NÃO chega nisso.
2. **Câmera nunca parada** e quase sempre combinada: afasta + anda de lado + desce ao mesmo tempo. Mais zoom-OUT que zoom-in (revela o lugar).
3. **O cenário vive**: água com textura andando em todo quadro, gotas, ondinha, mato balançando, raios de luz, poeira, chuva.
4. **Cada frase vira um plano**: "remos espirram" → corta pro close do remo pingando. Ilustração literal da fala.
5. **Cor apagada de cinema**: saturação metade da nossa, sombra forte nas bordas (vinheta), neblina. A cor forte aparece só no texto (palavra-chave vermelha/amarela).
6. **Tremor** de câmera nas cenas de tensão (perseguição de carro: 64% dos planos).
7. **Som contínuo**: ambiente (água, vento) o tempo todo + 1 efeito a cada ~1 s; silêncio só no clímax.
8. Personagem: pisca, olho arregala, boca mexe, corpo balança; poses trocam no meio do plano.
9. Legenda: CAIXA ALTA branca, 2 linhas, 1 palavra colorida; HUD canto esquerdo (DIA, hora, lugar, distância/regra); selo PARTE vermelho à direita.

## Por que o piloto parecia mais animado que o v2
Tinha 56% de planos com tremor, cortes a cada 2,5 s e 40% dos quadros com movimento na cena. O v2 trocou isso por zoom lento em foto parada e cor estourada.
