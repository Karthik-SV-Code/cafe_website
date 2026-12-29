# Cafe Corner Enterprise (v6 Production Fluid Edition)

Zero-dependency, **100% Pure Vegetarian** cafe ordering, **Table Services**, **Floor/Table Management**, **Light-Mode Kitchen Display System (KDS)**, **Held Bills Queue**, **Executive Admin Hub**, and **Print-Ready GST POS Billing** application.

## v6 Production Highlights
- **Fluid Motion System (`css/core/fluid.css`)**: Added unified spring & cubic-bezier easing (`--ease-fluid`, `--ease-spring`), smooth page arrival transitions, silky modal/popup open/close choreography with backdrop blur, hover zoom on menu photography, animated toast/cart-item entry, and full `prefers-reduced-motion` support.
- **Fluid UPI QR Experience**: Redesigned the UPI QR payment card with smooth reveal animation, elevated SVG frame, subtle scale interaction on hover/tap, and crisp alignment across Billing and the Guest Wi-Fi modal.
- **Complete Production Flow**: Pure light-mode brand palette (`#CB202D` / `#F6F5F1` / `#FFFFFF`), persistent side-by-side cart on Menu, reliable Held Bills drawer across all pages, guest quick-actions (Call Waiter, Cutlery, Water Refill, Wi-Fi Pass + QR), Light-Mode KDS, and Thermal/A4/KOT print engine.

## Quick Start
```bash
cd cafe-corner-enterprise
python3 -m http.server 8080
```
Open `http://localhost:8080` in your browser.
