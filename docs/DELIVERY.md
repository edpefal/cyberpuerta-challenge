# G6 · Entrega revisada
Esta fase sustituye cualquier instrucción anterior que envíe directamente tras G5. El orquestador ejecuta los comandos y presenta el resultado en el chat. El enunciado real determina los requisitos y el idioma.

1. Minutos 65–85. En paralelo con QA, ejecuta bash scripts/generate-delivery-report.sh. Es un dossier privado en el directorio común de Git, .harness/EVIDENCE-DRAFT.md. Pasa su ruta y el historial de Git al sexto agente. Redacta un borrador local sin tocar archivos preparados para G3.
2. Minutos 85–100. Tras G5 confirma el despliegue público en una sesión limpia. Registra stable según OPERACION. El SHA debe tener verificación satisfactoria. Si falta evidencia, indica qué falta. Nunca inventes una URL o un resultado.
3. Minutos 100–110. Delega al delivery-specialist el README de la app y las notas. El orquestador completa DEVLOG y QA-REPORT a partir de sus observaciones. Usa encabezados Markdown ## exactos de la tabla. Se admiten los equivalentes en inglés y español definidos en scripts/delivery.py. Sustituye textos entre corchetes. Mantén la línea URL de producción sin formato, idéntica en todos los archivos, con el enlace real en lugar del ejemplo.

    Production URL: https://mi-app.vercel.app

| Archivo | Secciones obligatorias |
|---|---|
| README.md | Setup, Architecture, Validation, Limitations |
| delivery/FINAL-NOTES.md y delivery/SHORT-NOTES.md | Objetivo, Estrategia, Arquitectura, IA, Intervenciones, Validación, Publicación, Limitaciones, Mejoras |
| delivery/PRODUCTION.md | Publicación, Validación. Incluye SHA completo del release y prueba anónima |
| docs/DEVLOG.md | Release history, Remaining limitations, Incidents and interventions |
| docs/QA-REPORT.md | Validación con resultados reales y omisiones |

Las notas completas sugieren 600–900 palabras y las breves 250–350. Adapta al campo real. Conserva ejemplos concretos de decisiones y resultados. Si el enunciado exige otro formato, presenta en el chat la adaptación exacta y revisa ese texto también. No publiques en Git ni Vercel material privado. Al actualizar, docs/FINAL-NOTES.md puede ser un archivo anterior. Conserva y reconcilia su contenido útil. La ubicación canónica es delivery/. No alteres el README del harness.

4. Ejecuta bash scripts/delivery-verify.sh. Genera delivery/DELIVERY-CHECKLIST.md. Resuelve los errores. Para cambios versionados usa G3 antes de cerrar. Ejecuta la verificación del proyecto en HEAD limpio y session.py audit. Las diferencias exclusivamente documentales con el SHA desplegado se permiten. Revisa cualquier otra diferencia antes de continuar.
5. Minutos 110–115. Ejecuta bash scripts/harness-review.sh --assessment. Proporciona el informe y los documentos al revisor. Corrige hallazgos, vuelve a verificar y repite la revisión si cambia el contenido. Registra únicamente el dictamen real con python3 scripts/delivery.py reviewed "resumen y limitaciones de la revisión". Si Codex falla, registra la revisión manual explícitamente sin atribuírsela.
6. Minutos 115–120. Muestra en el chat la URL, ambas versiones completas listas para copiar, limitaciones y resultado de la revisión. Pregunta por G6. Espera un mensaje independiente «Aprobado» o «Approved» para esa entrega. Solo entonces ejecuta python3 scripts/delivery.py approve "Aprobado" usando la respuesta real. Comprueba bash scripts/delivery-verify.sh. Un cambio de contenido o commit obliga a repetir revisión y aprobación. No reutilices G3 ni G5. El humano envía la respuesta.

El verificador local comprueba estructura y registros. La veracidad, calidad y disponibilidad pública requieren revisión humana. El modo conversacional confía en el orquestador. La lista y los registros privados no se envían. El informe conserva el último dictamen local en el área Git compartida.
