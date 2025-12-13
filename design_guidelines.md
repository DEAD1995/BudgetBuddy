# Design Guidelines: Bilan Annuel - Personal Finance Dashboard

## Design Approach: Data-First Dashboard System

**Selected Framework**: Material Design 3 with financial dashboard specialization  
**Rationale**: Information-dense financial application requiring clarity, trust, and professional polish. Prioritize data legibility and efficient workflows over marketing aesthetics.

**Core Principle**: Lead with data visualization, not decorative elements. Users arrive to see financial insights immediately.

---

## Layout Architecture

**Page Structure** (Full-width application layout):
1. **Header Bar** (Fixed top, h-16): Logo, "Bilan Annuel 2024", year selector dropdown, profile avatar
2. **Summary Cards Row** (Below header, px-8 py-6): 4-column grid showcasing key annual metrics
3. **Main Content Area** (Two-column grid on desktop: 60/40 split):
   - Left: Large revenue/expense charts
   - Right: Sidebar with category breakdowns and quick insights
4. **Data Tables Section** (Full-width): Detailed monthly/category breakdowns
5. **Action Footer** (Sticky bottom on scroll): "Exporter en Excel" primary button, secondary actions

**Spacing System**: Use Tailwind units of **4, 6, 8, 12** (p-4, gap-6, my-8, py-12). Consistent 6-unit gaps between major sections, 4-unit internal card padding.

**Responsive Behavior**:
- Desktop (lg:): 60/40 split, 4-column summary cards
- Tablet (md:): Single column, 2-column summary cards
- Mobile: Stacked layout, single-column cards

---

## Typography Hierarchy

**Fonts**: Roboto (headings) + Inter (body) via Google Fonts

**Scale**:
- Page Title: 32px/2rem, font-semibold
- Section Headers: 20px/1.25rem, font-semibold
- Card Titles: 14px/0.875rem, font-medium, uppercase tracking-wide
- Large Numbers (metrics): 36px/2.25rem, font-bold
- Body Text: 16px/1rem, font-normal
- Captions/Labels: 13px/0.8125rem, font-normal

**French Localization**: Ensure proper spacing for accented characters, comfortable line-height (1.5-1.6) for readability.

---

## Component Library

**Summary Cards** (grid-cols-4):
- Card structure: White background, subtle shadow, rounded-lg (8px)
- Content: Small label (uppercase), large metric number, percentage change indicator with trend arrow
- Examples: "Total Revenus", "Total Dépenses", "Économies", "Balance Nette"

**Charts & Visualizations**:
- **Primary Chart**: Line/area chart showing monthly revenue vs expenses (full-width of left column)
- **Donut Chart**: Category spending breakdown (right sidebar, top)
- **Bar Chart**: Monthly comparison bar chart (below line chart)
- Use charting library: Chart.js or Recharts with professional color palette

**Data Tables**:
- Striped rows for readability
- Headers with sort indicators
- Columns: Mois, Revenus, Dépenses, Balance, Actions
- Row height: h-12, text-sm

**Export Button** (Primary CTA):
- Large button: "Exporter en Excel" with Excel icon (Heroicons document-arrow-down)
- Prominent placement: Sticky footer bar or top-right of page
- Secondary action: "Imprimer le rapport"

**Navigation Elements**:
- Year selector: Dropdown showing "2024" with chevron-down icon
- Breadcrumb: Dashboard > Bilan Annuel
- Tabs for view switching: "Vue Globale", "Par Catégorie", "Comparaison"

---

## Visual Treatment

**Card Design**:
- Elevation: Subtle shadow (shadow-sm on cards, shadow-md on hover)
- Borders: 1px solid neutral-200 for table rows
- Radius: rounded-lg (8px) for cards, rounded-md (6px) for buttons

**Data Visualization Palette** (Professional, distinct):
- Revenue: Teal/Blue spectrum
- Expenses: Amber/Orange spectrum  
- Savings: Green spectrum
- Use 5-6 distinct category colors for pie/donut charts

**Icons**: Heroicons (outline style) for UI elements, solid style for category indicators

---

## Images Section

**No Hero Image**: This is a data dashboard - lead directly with summary cards and charts.

**Supporting Visuals**:
- **Empty States**: If no data available, show illustration placeholder with "Aucune donnée pour 2024" message
- **Category Icons**: Small icons (w-5 h-5) next to category names in tables (shopping cart, house, car, etc.)
- **Export Preview**: Optional small thumbnail preview of Excel export format

---

## Key Interactions

- **Year Selector**: Opens dropdown overlay to switch between years
- **Chart Tooltips**: Hover reveals exact values and percentages
- **Table Sorting**: Click column headers to sort ascending/descending
- **Export Flow**: Button triggers immediate Excel download with filename "bilan-annuel-2024.xlsx"

**Performance Note**: Lazy-load charts below fold, prioritize summary cards for instant visibility.