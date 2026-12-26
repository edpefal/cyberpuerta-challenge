# Mini tienda de tecnología

Catálogo y carrito mobile-first con React Native (Expo SDK 58, expo-router, TypeScript).

Production URL: https://cyberpuerta-challenge.vercel.app

## Setup

```bash
npm install
npx expo start --web
```

Para ver los estados de la app, agrega `?simulate=slow`, `?simulate=empty` o `?simulate=error` a la URL.

## Architecture

| Carpeta | Contenido |
|---|---|
| `src/domain` | Entidades, reglas puras (carrito, búsqueda, filtros) y puertos |
| `src/application` | Casos de uso |
| `src/infrastructure` | API HTTP, AsyncStorage y compartir |
| `src/presentation` | Pantallas, componentes y estado |
| `src/di` | Punto único de composición |
| `src/app` | Rutas de expo-router |

- La API solo pagina, así que se carga el catálogo completo (3 peticiones) y la búsqueda, los filtros y el orden ocurren en el cliente. Con miles de productos deberían pasar al servidor.
- El carrito se guarda localmente. Precio y existencias se actualizan al llegar la primera página y, después, cuando terminan juntas las restantes; un producto ausente solo se marca como no disponible con el catálogo completo.
- Las peticiones usan `cache: no-cache` para no mostrar inventario desactualizado.
- El tema claro u oscuro sigue al sistema.

## Validation

```bash
npx tsc --noEmit
npx expo lint
npm run test:unit
npx playwright install chromium   # solo la primera vez
npm run test:e2e
```

Las pruebas e2e usan una API simulada.

## Limitations

- Mientras cargan las páginas 2 y 3, el carrito puede permitir más unidades que el inventario de sus productos; se corrige cuando terminan.
- Con dos pestañas abiertas, una puede sobrescribir el carrito de la otra.
- Si el guardado local del carrito falla, no se avisa.
- Sin conexión, la primera carga falla.
- El enlace compartido desde una app nativa usa el esquema de la app; la app nativa no se ha probado.
- Sin revisión completa con lector de pantalla.
- El selector de capacidad es largo en pantallas pequeñas.
- Valores casi iguales de la API (1.9TB y 1.92TB) aparecen por separado.
- Las imágenes del detalle se ven suaves porque el original es pequeño.


## Cómo se construyó

El proyecto se desarrolló con IA bajo un harness con aprobación humana obligatoria: especificación → plan y diseño → cortes verticales → QA y revisión independiente → despliegue → entrega. Cada corte se aprobó antes de su commit y cada despliegue antes de publicarse.

Se usaron 6 agentes: especificación y plan, diseño de interfaz, desarrollo, QA, despliegue y documentación. Codex CLI actuó como revisor independiente.

| Documento | Contenido |
|---|---|
| [SPEC](docs/SPEC.md) | Requisitos y criterios de aceptación |
| [PLAN](docs/PLAN.md) | Cortes, tareas y ramas |
| [DESIGN](docs/DESIGN.md) | Diseño de la interfaz |
| [CONTROL](docs/CONTROL.md) | Reglas y puertas de aprobación |
| [HUMAN-REVIEW](docs/HUMAN-REVIEW.md) | Cómo se revisa cada cambio |
| [Agentes](.claude/agents) | Responsabilidad de cada agente |
| [Skill del flujo](.claude/skills/mobile-web-challenge/SKILL.md) | Orquestación |
| [Prompts](prompts) | Instrucciones del orquestador y del revisor |
| [Scripts](scripts) | Revisiones, verificación y despliegue |

Los documentos del harness (especificación, plan, reglas, agentes, prompts, scripts, etc.) se incluyen en el repositorio a propósito, para que esta prueba pueda auditarse. En un proyecto real se agregarían al `.gitignore`.

