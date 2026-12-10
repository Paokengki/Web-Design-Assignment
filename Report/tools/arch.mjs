// Chapter 3 diagrams: three-tier architecture and role-based navigation map.
const css = '.cluster rect{fill:#fafafa !important;stroke:#555 !important;stroke-width:1.5px !important} .cluster-label{font-weight:bold} .edgeLabel{font-size:15px}';
export default [
	{ name: 'Three_Tier_Architecture', width: 1900, css, fontSize: 18, rankSpacing: 60, nodeSpacing: 30, code: `flowchart TB
  subgraph T1["Tier 1 – Presentation (web browser)"]
    direction LR
    U1["Customer pages<br/>Home, Café menu, Cart, Checkout,<br/>Orders, Reviews, Track order"]
    U2["Control panel pages<br/>Promotions, Staff, Members, Cafés & menu,<br/>Reviews, Bills, Live orders"]
    U3["Kitchen and Courier dashboards"]
    U4["HTML5 + CSS3 + JavaScript (fetch API)<br/>GSAP animation, Leaflet map"]
  end
  subgraph T2["Tier 2 – Application / Business logic (Apache + PHP 8.2)"]
    direction LR
    P1["Page controllers<br/>customer/, admin/ and tracking/ folders"]
    P2["JSON APIs<br/>api/ and tracking/api/ folders"]
    P3["Shared services<br/>cart, payments, promo, reviews, loyalty"]
    P4["Security<br/>sessions, roles, CSRF token, password_hash"]
  end
  subgraph T3["Tier 3 – Data (MariaDB cafedash_db)"]
    direction LR
    D1[("20 tables<br/>User, Payment, Food, Promotion,<br/>Order_Tracking, Review …")]
    D2[("Image files<br/>material/&lt;café&gt;/&lt;dish&gt;.jpg")]
  end
  EXT1["Stripe Checkout<br/>(card payments & refunds)"]
  EXT2["OpenStreetMap tiles"]
  T1 -- "HTTP requests / fetch() calls ⇅ HTML pages and JSON responses" --> T2
  T2 -- "prepared SQL statements (mysqli) ⇅ result sets" --> T3
  T2 -- "HTTPS API" --> EXT1
  T1 -- "map tiles" --> EXT2
` },
	{ name: 'Navigation_Site_Map', width: 1700, css, fontSize: 17, rankSpacing: 55, nodeSpacing: 22, code: `flowchart LR
  H["Home page<br/>(index.php)"]
  subgraph G["Guest / Customer navigation bar"]
    direction TB
    C1["Cafés (browse & search)"] --> C2["Café menu → Dish options"]
    C2 --> C3["Cart drawer → Checkout → Stripe"]
    C3 --> C4["Order success / receipt"]
    C5["Orders (history)"] --> C6["Track order (live map)"]
    C7["Dashboard (profile, addresses, rewards)"]
    C8["My reviews"]
    C9["Sign in / Join"]
  end
  subgraph A["Control panel side bar (Manager / Super Admin)"]
    direction TB
    A1["Overview"]
    A2["Promotions"]
    A3["Cafés & menu"]
    A4["Members"]
    A5["Reviews & ratings"]
    A6["Bills & receipts"]
    A7["Live orders (deliveries)"]
    A8["Staff & roles (Super Admin only)"]
  end
  subgraph K["Kitchen Staff"]
    K1["Kitchen orders queue"]
  end
  subgraph R["Courier"]
    R1["My deliveries + GPS"]
  end
  H --> G
  H -- "Staff sign in" --> A
  H -- "Kitchen sign in" --> K
  H -- "Courier sign in" --> R` },
];
