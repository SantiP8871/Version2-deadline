@import 'tailwindcss';
@import 'tw-animate-css';
@import 'shadcn/tailwind.css';

@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-sans: 'Geist', 'Geist Fallback', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'Geist Mono', 'Geist Mono Fallback', ui-monospace, monospace;
  --color-sidebar-ring: var(--sidebar-ring);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar: var(--sidebar);
  --color-chart-5: var(--chart-5);
  --color-chart-4: var(--chart-4);
  --color-chart-3: var(--chart-3);
  --color-chart-2: var(--chart-2);
  --color-chart-1: var(--chart-1);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --color-foreground: var(--foreground);
  --color-background: var(--background);
  --color-success: var(--success);
  --color-danger: var(--danger);
  --color-warning: var(--warning);
  --color-info: var(--info);
  --color-linked: var(--linked);
  --color-overdue: var(--overdue);
  --color-on-accent: var(--on-accent);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
  color-scheme: dark;
  --background: oklch(0.16 0.012 265);
  --foreground: oklch(0.96 0.005 265);
  --card: oklch(0.2 0.014 265);
  --card-foreground: oklch(0.96 0.005 265);
  --popover: oklch(0.21 0.014 265);
  --popover-foreground: oklch(0.96 0.005 265);
  --primary: oklch(0.74 0.16 55);
  --primary-foreground: oklch(0.18 0.05 55);
  --secondary: oklch(0.26 0.014 265);
  --secondary-foreground: oklch(0.96 0.005 265);
  --muted: oklch(0.25 0.012 265);
  --muted-foreground: oklch(0.68 0.01 265);
  --accent: oklch(0.27 0.02 265);
  --accent-foreground: oklch(0.96 0.005 265);
  --destructive: oklch(0.62 0.2 25);
  --border: oklch(1 0 0 / 11%);
  --input: oklch(1 0 0 / 14%);
  --ring: oklch(0.74 0.16 55);
  --chart-1: oklch(0.74 0.16 55);
  --chart-2: oklch(0.62 0.2 25);
  --chart-3: oklch(0.72 0.14 160);
  --chart-4: oklch(0.7 0.12 240);
  --chart-5: oklch(0.8 0.14 90);
  --radius: 0.625rem;
  --sidebar: oklch(0.2 0.014 265);
  --sidebar-foreground: oklch(0.96 0.005 265);
  --sidebar-primary: oklch(0.74 0.16 55);
  --sidebar-primary-foreground: oklch(0.18 0.05 55);
  --sidebar-accent: oklch(0.27 0.02 265);
  --sidebar-accent-foreground: oklch(0.96 0.005 265);
  --sidebar-border: oklch(1 0 0 / 11%);
  --sidebar-ring: oklch(0.74 0.16 55);
  /* Estados y acentos semánticos */
  --success: #34d399;
  --danger: #f87171;
  --warning: #fb923c;
  --info: #7dd3fc;
  --linked: #fcd34d;
  --overdue: #c084fc;
  --on-accent: oklch(0.16 0.012 265);
  /* Importancia */
  --imp-bajo: #94a3b8;
  --imp-medio: #facc15;
  --imp-alto: #fb923c;
  --imp-critico: #f87171;
  /* Colores identificatorios de materias */
  --subject-1: #38bdf8;
  --subject-2: #34d399;
  --subject-3: #fb7185;
  --subject-4: #facc15;
  --subject-5: #818cf8;
  --subject-6: #2dd4bf;
  --subject-7: #f472b6;
  --subject-8: #a3e635;
  /* Escala del heatmap */
  --heat-1: rgba(249, 115, 22, 0.14);
  --heat-2: rgba(249, 115, 22, 0.28);
  --heat-3: rgba(239, 68, 68, 0.38);
  --heat-4: rgba(239, 68, 68, 0.58);
  --heat-leg-0: rgba(255, 255, 255, 0.06);
  --heat-leg-1: rgba(249, 115, 22, 0.25);
  --heat-leg-2: rgba(249, 115, 22, 0.5);
  --heat-leg-3: rgba(239, 68, 68, 0.7);
  --heat-leg-4: rgba(239, 68, 68, 1);
  /* Ambient Glow (Addendum 6): dos focos difusos detrás de la UI.
     Oscuro: naranja arriba-izq (nace del logo) + azul/violeta abajo-der. */
  --glow-a: rgba(249, 140, 50, 0.17);
  --glow-b: rgba(99, 102, 241, 0.14);
  --glow-a-size: 42rem;
  --glow-b-size: 46rem;
  /* Paneles flotantes de cristal: bordes que captan la luz */
  --panel-bg: color-mix(in oklab, var(--card) 72%, transparent);
  --panel-border: rgba(255, 255, 255, 0.13);
  --panel-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 1px 0 0 rgba(249, 140, 50, 0.06),
    inset -1px -1px 0 rgba(99, 102, 241, 0.07),
    0 8px 28px rgba(0, 0, 0, 0.3);
}

/* ── Tema Claro ─────────────────────────────────────────────── */
.theme-light {
  color-scheme: light;
  --background: oklch(0.98 0.003 265);
  --foreground: oklch(0.22 0.012 265);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.22 0.012 265);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.22 0.012 265);
  --primary: oklch(0.6 0.16 55);
  --primary-foreground: oklch(0.99 0 0);
  --secondary: oklch(0.95 0.005 265);
  --secondary-foreground: oklch(0.22 0.012 265);
  --muted: oklch(0.945 0.005 265);
  --muted-foreground: oklch(0.5 0.012 265);
  --accent: oklch(0.93 0.008 265);
  --accent-foreground: oklch(0.22 0.012 265);
  --destructive: oklch(0.55 0.2 25);
  --border: oklch(0 0 0 / 10%);
  --input: oklch(0 0 0 / 13%);
  --ring: oklch(0.6 0.16 55);
  --sidebar: oklch(1 0 0);
  --sidebar-foreground: oklch(0.22 0.012 265);
  --sidebar-primary: oklch(0.6 0.16 55);
  --sidebar-primary-foreground: oklch(0.99 0 0);
  --sidebar-accent: oklch(0.93 0.008 265);
  --sidebar-accent-foreground: oklch(0.22 0.012 265);
  --sidebar-border: oklch(0 0 0 / 10%);
  --sidebar-ring: oklch(0.6 0.16 55);
  --success: #059669;
  --danger: #dc2626;
  --warning: #ea580c;
  --info: #0369a1;
  --linked: #b45309;
  --overdue: #9333ea;
  --on-accent: #ffffff;
  --imp-bajo: #64748b;
  --imp-medio: #a16207;
  --imp-alto: #c2410c;
  --imp-critico: #dc2626;
  --subject-1: #0284c7;
  --subject-2: #059669;
  --subject-3: #e11d48;
  --subject-4: #ca8a04;
  --subject-5: #4f46e5;
  --subject-6: #0d9488;
  --subject-7: #db2777;
  --subject-8: #65a30d;
  --heat-1: rgba(249, 115, 22, 0.15);
  --heat-2: rgba(249, 115, 22, 0.3);
  --heat-3: rgba(220, 38, 38, 0.32);
  --heat-4: rgba(220, 38, 38, 0.52);
  --heat-leg-0: rgba(0, 0, 0, 0.06);
  --heat-leg-1: rgba(249, 115, 22, 0.3);
  --heat-leg-2: rgba(249, 115, 22, 0.55);
  --heat-leg-3: rgba(220, 38, 38, 0.7);
  --heat-leg-4: rgba(220, 38, 38, 1);
  /* Ambient Glow adaptado a claro: washes de color muy sutiles (3-5%),
     más textura de fondo que efecto de iluminación. */
  --glow-a: rgba(234, 88, 12, 0.05);
  --glow-b: rgba(79, 70, 229, 0.04);
  --glow-a-size: 40rem;
  --glow-b-size: 44rem;
  /* En claro la elevación se logra con sombra suave, no con brillo de borde */
  --panel-bg: color-mix(in oklab, var(--card) 88%, transparent);
  --panel-border: rgba(0, 0, 0, 0.08);
  --panel-shadow:
    0 1px 2px rgba(15, 23, 42, 0.05),
    0 8px 24px rgba(15, 23, 42, 0.07);
}

/* ── Tema Pastel ────────────────────────────────────────────── */
.theme-pastel {
  color-scheme: light;
  --background: oklch(0.965 0.012 80);
  --foreground: oklch(0.32 0.02 285);
  --card: oklch(0.99 0.006 80);
  --card-foreground: oklch(0.32 0.02 285);
  --popover: oklch(0.99 0.006 80);
  --popover-foreground: oklch(0.32 0.02 285);
  --primary: oklch(0.78 0.09 55);
  --primary-foreground: oklch(0.28 0.05 55);
  --secondary: oklch(0.93 0.015 80);
  --secondary-foreground: oklch(0.32 0.02 285);
  --muted: oklch(0.925 0.014 80);
  --muted-foreground: oklch(0.52 0.02 285);
  --accent: oklch(0.91 0.02 80);
  --accent-foreground: oklch(0.32 0.02 285);
  --destructive: oklch(0.62 0.13 20);
  --border: oklch(0.32 0.02 285 / 12%);
  --input: oklch(0.32 0.02 285 / 15%);
  --ring: oklch(0.78 0.09 55);
  --sidebar: oklch(0.99 0.006 80);
  --sidebar-foreground: oklch(0.32 0.02 285);
  --sidebar-primary: oklch(0.78 0.09 55);
  --sidebar-primary-foreground: oklch(0.28 0.05 55);
  --sidebar-accent: oklch(0.91 0.02 80);
  --sidebar-accent-foreground: oklch(0.32 0.02 285);
  --sidebar-border: oklch(0.32 0.02 285 / 12%);
  --sidebar-ring: oklch(0.78 0.09 55);
  --success: #3f8f6d;
  --danger: #c96a6a;
  --warning: #c9813f;
  --info: #5f92b8;
  --linked: #ab8a3c;
  --overdue: #9a86c9;
  --on-accent: oklch(0.3 0.02 285);
  --imp-bajo: #8b93a7;
  --imp-medio: #ab8a3c;
  --imp-alto: #c9813f;
  --imp-critico: #c96a6a;
  --subject-1: #7fbfe0;
  --subject-2: #8fd0ae;
  --subject-3: #eda2af;
  --subject-4: #e0c377;
  --subject-5: #a9aee8;
  --subject-6: #83ccc4;
  --subject-7: #e8a8cc;
  --subject-8: #bccf85;
  --heat-1: rgba(244, 162, 97, 0.22);
  --heat-2: rgba(244, 162, 97, 0.4);
  --heat-3: rgba(231, 111, 81, 0.42);
  --heat-4: rgba(231, 111, 81, 0.62);
  --heat-leg-0: rgba(60, 50, 80, 0.08);
  --heat-leg-1: rgba(244, 162, 97, 0.35);
  --heat-leg-2: rgba(244, 162, 97, 0.6);
  --heat-leg-3: rgba(231, 111, 81, 0.75);
  --heat-leg-4: rgba(231, 111, 81, 1);
  /* Ambient Glow pastel: focos más saturados que en oscuro para notarse
     sobre un fondo que ya tiene color. Durazno/coral + lavanda. */
  --glow-a: rgba(244, 152, 108, 0.28);
  --glow-b: rgba(167, 155, 233, 0.26);
  --glow-a-size: 44rem;
  --glow-b-size: 48rem;
  --panel-bg: color-mix(in oklab, var(--card) 76%, transparent);
  --panel-border: rgba(120, 95, 70, 0.16);
  --panel-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.65),
    inset 1px 0 0 rgba(244, 152, 108, 0.16),
    inset -1px -1px 0 rgba(167, 155, 233, 0.18),
    0 6px 20px rgba(120, 95, 110, 0.12);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
    /* Ambient Glow (Addendum 6): dos focos de luz difusos detrás de toda la UI.
       Superior-izquierdo cálido (nace del logo) + inferior-derecho frío.
       Fijos al viewport para que acompañen toda la app, no solo la vista inicial. */
    background-image:
      radial-gradient(var(--glow-a-size) circle at -4rem -4rem, var(--glow-a), transparent 68%),
      radial-gradient(var(--glow-b-size) circle at calc(100% + 6rem) calc(100% + 6rem), var(--glow-b), transparent 68%);
    background-attachment: fixed;
  }
}

@layer components {
  /* Panel flotante de cristal (Addendum 6): fondo translúcido con blur,
     bordes que captan la luz ambiente (o sombra suave en tema claro). */
  .glass-panel {
    background-color: var(--panel-bg);
    border-color: var(--panel-border);
    box-shadow: var(--panel-shadow);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }

  /* Los modales también son paneles flotantes, en toda la app */
  [data-slot='dialog-content'],
  [data-slot='popover-content'] {
    background-color: color-mix(in oklab, var(--popover) 88%, transparent);
    border: 1px solid var(--panel-border);
    box-shadow: var(--panel-shadow);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
  }
}
